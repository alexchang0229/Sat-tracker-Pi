#include <AccelStepper.h>
// Azimuth stepper pins //
#define AZmotorPin1 4  // IN1 on the ULN2003 driver
#define AZmotorPin2 5  // IN2 on the ULN2003 driver
#define AZmotorPin3 6  // IN3 on the ULN2003 driver
#define AZmotorPin4 7  // IN4 on the ULN2003 driver
bool AZRun = true;
// Elevation stepper pins //
#define ELmotorPin1 8
#define ELmotorPin2 9
#define ELmotorPin3 10
#define ELmotorPin4 11
bool ELRun = true;

#define DEBUG                 // Enable status/error messages over serial.
// #define VERBOSE            // Also echo every move command. At 5 commands/s this fills the 64-byte
                              // TX buffer and Serial.print blocks, which makes the steppers stutter.
#define MotorInterfaceType 8  // Define the AccelStepper interface type; 4 wire motor in half step mode:
AccelStepper stepperAZ = AccelStepper(MotorInterfaceType, AZmotorPin1, AZmotorPin3, AZmotorPin2, AZmotorPin4);
AccelStepper stepperEL = AccelStepper(MotorInterfaceType, ELmotorPin1, ELmotorPin3, ELmotorPin2, ELmotorPin4);

#define AZLimitSwitchPin 12  // Pin for the limit switch

float oneTurn = 4096;
float maxSpeed = 500.0;
float maxAccel = 100.0;
float elOffsetDegrees = 30.0;  // Elevation home position offset in degrees

// Non-blocking serial reading
const int MAX_COMMAND_LENGTH = 32;
char commandBuffer[MAX_COMMAND_LENGTH + 1];
int commandLength = 0;
bool discardingCommand = false;  // Set when a line is too long; drop bytes until the next newline

// Homing gives up after this much azimuth travel without hitting the limit switch
const long MAX_HOMING_STEPS = 4096 * 1.25;

// Motor timeout variables
unsigned long lastCommandTime = 0;
const unsigned long MOTOR_TIMEOUT = 5000;  // 5 seconds in milliseconds
bool motorsEnabled = true;

void setup() {
  // Serial carries the move commands, so it is always on
  Serial.begin(9600);
  while (!Serial) {
    delay(10);
  }
#ifdef DEBUG
  Serial.println("Hello");
#endif

  stepperAZ.setMaxSpeed(maxSpeed);
  stepperAZ.setAcceleration(maxAccel);

  stepperEL.setMaxSpeed(maxSpeed);
  stepperEL.setAcceleration(maxAccel);

  // Configure limit switch pin
  pinMode(AZLimitSwitchPin, INPUT);

  // Home azimuth //
  stepperAZ.runToNewPosition(-600);  // Inital move in case AZ axis is already sitting on limit switch
  long homingTravel = 0;
  while (AZRun == true) {
    int AZswitch = digitalRead(AZLimitSwitchPin);
    if (stepperAZ.distanceToGo() == 0) {
      if (homingTravel >= MAX_HOMING_STEPS) {
        // More than a full turn without hitting the switch: stop instead of winding the cables
        stepperAZ.disableOutputs();
        stepperEL.disableOutputs();
        Serial.println("ERROR: AZ homing failed, limit switch not found. Halting.");
        while (true) {
          delay(1000);
        }
      }
      // if limit switch wasn't hit, keep going
      stepperAZ.setCurrentPosition(0);
      stepperAZ.moveTo(2000);
      homingTravel += 2000;
    } else if (AZswitch == HIGH) {
      // If limit switch has been hit, stop and go to start position
      AZRun = false;
      stepperAZ.setCurrentPosition(0);
      stepperAZ.runToNewPosition(-200);
      stepperAZ.setCurrentPosition(0);
    }
    stepperAZ.run();
  }

  // Home elevation //
  stepperEL.runToNewPosition(1300);
  stepperEL.setCurrentPosition(0);
  stepperEL.runToNewPosition(-450);
  // Set current position to offset (home position = 30 degrees elevation)
  long elOffsetSteps = (elOffsetDegrees / 360.0) * oneTurn;
  stepperEL.setCurrentPosition(-elOffsetSteps);

#ifdef DEBUG
  Serial.print("EL motor homed at ");
  Serial.print(elOffsetDegrees);
  Serial.print(" degrees offset (");
  Serial.print(elOffsetSteps);
  Serial.println(" steps)");
  Serial.println("READY");
#endif

  stepperAZ.disableOutputs();
  stepperEL.disableOutputs();
}

/**
 * Process a complete command string
 */
void processCommand(String input) {
  input.trim();

  // Update last command time and enable motors
  lastCommandTime = millis();
  if (!motorsEnabled) {
    stepperAZ.enableOutputs();
    stepperEL.enableOutputs();
    motorsEnabled = true;
  }

  int index = 0;
  while (index < input.length()) {
    char motor = input.charAt(index);

    index++;
    if (index >= input.length() || (!isDigit(input.charAt(index)) && input.charAt(index) != '-' && input.charAt(index) != '.')) {
#ifdef DEBUG
      Serial.println("Invalid input format. Use 'A<angle>B<angle>'");
#endif
      return;
    }

    int angleStart = index;
    while (index < input.length() && (isDigit(input.charAt(index)) || input.charAt(index) == '-' || input.charAt(index) == '.')) {
      stepperAZ.run();
      stepperEL.run();
      index++;
    }

    float angle = input.substring(angleStart, index).toFloat();
    long steps = (angle / 360.0) * oneTurn;

    if (motor == 'A' || motor == 'a') {
      stepperAZ.moveTo(steps);
#ifdef VERBOSE
      Serial.print("Moving AZ motor to ");
      Serial.print(angle);
      Serial.println(" degrees");
#endif
    } else if (motor == 'B' || motor == 'b') {
      stepperEL.moveTo(-steps);
#ifdef VERBOSE
      Serial.print("Moving EL motor to ");
      Serial.print(angle);
      Serial.println(" degrees");
#endif
    } else {
#ifdef DEBUG
      Serial.println("Invalid motor selection. Use 'A' for AZ or 'B' for EL.");
#endif
    }
  }
}

/**
 * Reads whatever serial bytes are available without blocking, and runs each complete line
 */
void readSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      if (!discardingCommand && commandLength > 0) {
        commandBuffer[commandLength] = '\0';
        processCommand(String(commandBuffer));
      }
      commandLength = 0;
      discardingCommand = false;
    } else if (c == '\r' || discardingCommand) {
      // ignore
    } else if (commandLength < MAX_COMMAND_LENGTH) {
      commandBuffer[commandLength++] = c;
    } else {
#ifdef DEBUG
      Serial.println("Command too long, ignoring");
#endif
      discardingCommand = true;
      commandLength = 0;
    }
  }
}

void loop() {
  stepperAZ.run();
  stepperEL.run();
  readSerial();

  // Turn off the coils once both motors are idle and no command has arrived for a while
  bool idle = stepperAZ.distanceToGo() == 0 && stepperEL.distanceToGo() == 0;
  if (motorsEnabled && idle && (millis() - lastCommandTime > MOTOR_TIMEOUT)) {
    motorsEnabled = false;
    stepperAZ.disableOutputs();
    stepperEL.disableOutputs();
  }
}

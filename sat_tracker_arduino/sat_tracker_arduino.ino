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

#define DEBUG                 // Enable serial output.
#define MotorInterfaceType 8  // Define the AccelStepper interface type; 4 wire motor in half step mode:
AccelStepper stepperAZ = AccelStepper(MotorInterfaceType, AZmotorPin1, AZmotorPin3, AZmotorPin2, AZmotorPin4);
AccelStepper stepperEL = AccelStepper(MotorInterfaceType, ELmotorPin1, ELmotorPin3, ELmotorPin2, ELmotorPin4);

#define AZLimitSwitchPin 12  // Pin for the limit switch

float oneTurn = 4096;
float maxSpeed = 500.0;
float maxAccel = 100.0;
float elOffsetDegrees = 30.0;  // Elevation home position offset in degrees

// Non-blocking serial reading
String commandBuffer = "";
const int MAX_COMMAND_LENGTH = 32;

// Motor timeout variables
unsigned long lastCommandTime = 0;
const unsigned long MOTOR_TIMEOUT = 5000;  // 5 seconds in milliseconds
bool motorsEnabled = true;

void setup() {
  // put your setup code here, to run once:

#ifdef DEBUG
  Serial.begin(9600);
  while (!Serial) {
    delay(10);
  }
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
  while (AZRun == true) {
    int AZswitch = digitalRead(AZLimitSwitchPin);
    if (stepperAZ.distanceToGo() == 0) {
      // if limit switch wasn't hit, keep going
      stepperAZ.setCurrentPosition(0);
      stepperAZ.moveTo(2000);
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

  digitalWrite(AZmotorPin1, LOW);
  digitalWrite(AZmotorPin2, LOW);
  digitalWrite(AZmotorPin3, LOW);
  digitalWrite(AZmotorPin4, LOW);

  digitalWrite(ELmotorPin1, LOW);
  digitalWrite(ELmotorPin2, LOW);
  digitalWrite(ELmotorPin3, LOW);
  digitalWrite(ELmotorPin4, LOW);
}

/**
 * Process a complete command string
 */
void processCommand(String input) {
  input.trim();

  // Update last command time and enable motors
  lastCommandTime = millis();
  motorsEnabled = true;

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
#ifdef DEBUG
      Serial.print("Moving AZ motor to ");
      Serial.print(angle);
      Serial.println(" degrees");
#endif
    } else if (motor == 'B' || motor == 'b') {
      stepperEL.moveTo(-steps);
#ifdef DEBUG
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

void loop() {
  stepperAZ.run();
  stepperEL.run();
  if (Serial.available()) {
    String input = Serial.readStringUntil('\n');
    processCommand(input);
  }

  // Check if motors should be disabled due to timeout
  if (motorsEnabled && (millis() - lastCommandTime > MOTOR_TIMEOUT)) {
    motorsEnabled = false;
    // Turn off coils when motors are disabled or have reached target
    if (!motorsEnabled || stepperAZ.distanceToGo() == 0) {
      digitalWrite(AZmotorPin1, LOW);
      digitalWrite(AZmotorPin2, LOW);
      digitalWrite(AZmotorPin3, LOW);
      digitalWrite(AZmotorPin4, LOW);
    }
    if (!motorsEnabled || stepperEL.distanceToGo() == 0) {
      digitalWrite(ELmotorPin1, LOW);
      digitalWrite(ELmotorPin2, LOW);
      digitalWrite(ELmotorPin3, LOW);
      digitalWrite(ELmotorPin4, LOW);
    }
  }
}

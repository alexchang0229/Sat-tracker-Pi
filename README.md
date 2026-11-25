# Satellite Tracker

A real-time satellite tracking application built with Electron, React, and bundled using Vite. This application visualizes satellite positions on a 3D globe, calculates upcoming passes, and controls physical motors to automatically point an antenna at tracked satellites.

![Satellite Tracker Interface](screenshot.png)


## Interface setup
### Prerequisites

- Node.js (I'm using v22)
- npm or yarn

1. Clone the repository
2. Install dependencies in /interface: `npm install`
3. Configure your location: Edit `config.json` to set your ground station coordinates
4. For testing you can also choose a custom start timestamp and run speed in `config.json` (useful for testing passes without having to wait)
5. Start the development server with hot reload: `npm run dev`

## Hardware setup
### Prerequisites

- 3D printer
- 28byj-48 5V stepper motor with driver (x2)
- Arduino uno
- Limit switch
- Arduino IDE

1. Print and assemble antenna
2. Connect the motor pins to the Arduino, azimuth motor on pins 4,5,6,7 and elevation motor on pins 8,9,10,11
3. Connect limit switch to pin 12
4. Verify connections, change `sat_tracker_arduino/sat_tracker_arduino.ino` if needed
5. Install AccelStepper in your Arduino IDE
6. Compile and upload `sat_tracker_arduino/sat_tracker_arduino.ino`
7. Antenna should attempt to home on start up

## Configuration

The application is configured via [interface/config.json](interface/config.json). It is read once at startup, so restart the app after editing it. Satellites added, removed or refreshed from the Settings panel are saved back to it immediately.

In a packaged build, `config.json` is copied on first run to the app's user data directory (e.g. `~/.config/Satellite Tracker/` on Linux, `~/Library/Application Support/Satellite Tracker/` on macOS), and that copy is the one to edit.

```json
{
  "time": {
    "useSimulatedTime": false,
    "simulatedStartDate": "2025-01-15T12:00:00Z",
    "simulatedTimeSpeed": 2.5
  },
  "station": {
    "name": "Ground Station",
    "lat": 40.7128,
    "lon": -74.0060,
    "height": 10,
    "minElevation": 5
  },
  "satTLEs": [
    {
      "name": "ISS (ZARYA)",
      "line1": "1 25544U 98067A   ...",
      "line2": "2 25544  51.6416 ..."
    }
  ]
}
```

### Configuration Options

**Time Settings:**
- `useSimulatedTime`: Set to `true` for simulated time, `false` for real-time
- `simulatedStartDate`: Starting datetime for simulation (ISO format)
- `simulatedTimeSpeed`: Time multiplier (e.g., 2.5 = 2.5x faster than real-time)

**Ground Station:**
- `name`: Station name
- `lat`: Latitude in degrees
- `lon`: Longitude in degrees
- `height`: Elevation above sea level in meters
- `minElevation`: Minimum elevation angle in degrees for passes to be displayed

**Satellite TLEs:**
- Array of satellites with Two-Line Element (TLE) data
- Get TLEs from [CelesTrak](https://celestrak.org/)

## Author

Alex Chang - alexyuchang229@gmail.com

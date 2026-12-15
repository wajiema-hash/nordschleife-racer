# Nordschleife — Green Hell Racing

A browser-based 3D racing simulator built with Three.js and Vite. It runs locally or directly in StackBlitz.

## Open in StackBlitz

Import the repository at [stackblitz.com/github/wajiema-tech/nordschleife-racer](https://stackblitz.com/github/wajiema-tech/nordschleife-racer). The repository is private, so authorize StackBlitz to access it when prompted.

## Run it

```bash
npm install
npm run dev
```

StackBlitz installs the dependencies and starts the dev server automatically on import.

## Controls

- **W / Up:** accelerate
- **S / Down:** brake, then reverse
- **A:** steer right
- **D:** steer left
- **Left / Right:** steer left / right
- **Space:** handbrake
- **C:** cycle chase, high, and close camera
- **Esc:** pause / resume

Use the dealership to buy serviced cars or browse the junkyard for cheap project cars. Damaged cars must be repaired in the garage before racing; ownership, condition, engine swaps, and your €80,000 starting balance save locally. Off-track excursions and barrier hits damage the active car and reduce its performance. One-lap races match the selected class, award position-based prize money, and return a results screen; free-drive laps pay a smaller completion bonus. Nine inline-four, inline-six, V8, V12, and VR engine variants can be installed with naturally aspirated, turbocharged, or supercharged induction. Power, boost response, condition, and engine mass feed into each car's handling and speed. Garage cars include coupe, hatchback, supercar, muscle-car, and sedan body profiles.

Each car has its own top speed, acceleration, braking, tire grip, mass, and livery. Steering acts on the front tires and a simplified tire-force/yaw model moves the car through world space; the track no longer guides the car through corners. You have to steer, brake, and manage grip yourself, and leaving the asphalt reduces traction. Start a free drive or race against three or six moving AI rivals; race position updates as you pass them. The game also includes three camera distances, engine audio, lap timing and a locally saved best lap, corner callouts, a track minimap, barriers, forest scenery, and a responsive HUD.

The circuit is an original 3D interpretation inspired by the Nordschleife and its named corners, not a survey-accurate track map. Handling is simulator-inspired but simplified for keyboard play; this is not a tire, suspension, or telemetry-accurate Assetto Corsa replacement.

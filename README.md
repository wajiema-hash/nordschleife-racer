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

Use the dealership to buy serviced cars or browse the junkyard for cheap project cars. Damaged cars must be repaired in the garage before racing; ownership, condition, engine swaps, and your €80,000 starting balance save locally. Off-track excursions and barrier hits damage the active car and reduce its performance. One-lap races match the selected class, award position-based prize money, and return a results screen; free-drive laps pay a smaller completion bonus. Nine inline-four, inline-six, V8, V12, and VR engine variants can be installed with naturally aspirated, turbocharged, or supercharged induction. Power, boost response, condition, and engine mass feed into each car's handling and speed. Each of the nine garage cars has its own procedural real-car-inspired model: Porsche 911 and Cayman, BMW M4 and M3, Mercedes-AMG GT, Toyota GR86, Honda Civic Type R, Nissan GT-R, and Ford Mustang. Their proportions, cabin placement, wheelbase, front fascia, light signatures, side details, and aero differ; race rivals use their matching models too.

The circuit now uses rolling elevation, a crest, a deep dip, and curvature-driven banking; grade changes acceleration, camber changes lateral load, and the car/camera follow road pitch. Steering acts on the front tires and a simplified tire-force/yaw model moves the car through world space; the track does not guide you through corners. Grip is tighter, braking competes with cornering tire force, and leaving the asphalt sharply reduces traction and wears the car. Races use same-class rivals with a closer pace, prize payouts, and a chequered-flag finish. The game also includes three camera distances, engine audio, lap timing and a locally saved best lap, corner callouts, a track minimap, barriers, forest scenery, and a responsive HUD.

The circuit is an original 3D interpretation inspired by the Nordschleife and its named corners, not a survey-accurate track map. Elevation and banking are procedural approximations, and handling is simulator-inspired but simplified for keyboard play; this is not a tire, suspension, or telemetry-accurate Assetto Corsa replacement.

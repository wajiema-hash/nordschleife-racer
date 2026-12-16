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
- **Shift:** use installed NOS while accelerating
- **E / Q:** shift up / down with a manual gearbox
- **C:** cycle chase, high, close, and hood cameras
- **Esc:** open the pause menu; resume, restart, or abandon the race
- **R:** recover to the nearest point on the circuit (or reset to your current position on the drag strip)
- **Touch screens:** on-screen steering, throttle, brake, NOS, camera, and pause controls

Open **Settings** from the top bar to choose a Performance, Balanced, High, or Ultra preset; adjust render scale, MSAA, shadows, engine volume, speed units, steering sensitivity, camera field of view, and HUD size. Settings are saved in the browser. With bilinear upscaling and MSAA off, the game renders directly to a scaled canvas to avoid an extra full-screen upscaling pass; FSR or MSAA uses the offscreen render path. Upscaling offers standard bilinear or AMD FSR 1 EASU spatial upscaling; it does not include temporal FSR 2/3. DLSS is unavailable because its native NVIDIA integration is not exposed to browser WebGL. Bilinear/trilinear settings control texture minification filters; the current scene uses procedural materials without image textures. Four-times supersampling can reach 16K on a 4K viewport, subject to the GPU/browser's renderbuffer limits, and can require over 1 GB of GPU memory. Rendering is capped at the device limit (up to 16,384 pixels per edge); frame pacing remains browser/display-managed.

The game opens in a 3D showroom where you can orbit and zoom around your car. Use the searchable, class-filtered dealership to buy new cars or browse the junkyard for cheap project cars. The 66-car roster spans 11 classes, with at least five cars in every class; GT3 has seven and GT4 has five. Rally is an established class with ten cars, including rallycross, stage-rally, and rally-raid setups. Four new JDM touge cars join the Sports Car class: AE86, Silvia S15, RX-7 FD, and A80 Supra. Cars use distinct procedural body profiles with car-specific factory engines, induction, and setup. Every car keeps its own factory tune, installed setup, and NOS kit/charge in the local garage save; older saves are upgraded to the selected car's own baseline tune.

The engine swap catalog includes 88 named powerplants (plus the original generic engine presets) spanning Japan, Germany, the United States, Italy, France, and other European makers, with a focus on recognizable 1970s–2000s engines. Examples include Toyota 2JZ/1JZ/3S-GTE/G16E, Nissan RB/SR, Honda B/K/F/C, Mitsubishi 4G63/6G74, Subaru EJ, Mazda rotary, BMW M/S, Mercedes AMG, Porsche flat-six, GM LS, Ford Windsor/Coyote/Cosworth YB, Chrysler Hemi, Ferrari, Lamborghini, Renault, and Peugeot families. Choose from 19 dedicated turbocharger, roots/twin-screw, and centrifugal supercharger hardware options—including ProCharger-style units—plus three naturally aspirated/legacy presets (22 selectable choices total). Five selectable nitrous systems vary in shot size, bottle duration, and cost; each car's selected kit and remaining charge are saved separately, and Shift deploys it while accelerating.

Removing a car's installed turbocharger or supercharger to return the same engine to naturally aspirated operation is free; engine swaps and newly installed induction hardware are priced separately.

Every listed engine includes an approximate stock-internals power and boost reference, and each induction part has its own boost and output ceiling. Fuel-system and cooling setup affect the displayed build envelope; exceeding the estimated stock-internals power is flagged in the garage rather than presented as a guaranteed safe limit. These figures are illustrative reference ranges, not promises: real limits depend on engine revision, wear, fuel, tuning, and supporting hardware. A car can race at any condition; damage reduces output and grip, while repairs remain optional. Off-track excursions and barrier hits damage the active car and reduce its performance. One-lap races match the selected class, award position-based prize money, and return a results screen; free-drive laps pay a smaller completion bonus.

Choose between fourteen closed routes: the 20.8 km Nordschleife, Alpine Ring, Coastal Grand Prix, Highlands Sprint, Desert Apex Raceway, Pacific Ridge Circuit, Black Forest GP, Grand Endurance Circuit, Forest Rallycross Park, Highland Rally Raid Loop, Haruna Touge Uphill/Descent Loops, and original Irohazaka- and Hakone-inspired touge loops. Rally routes use narrower gravel or dirt surfaces with lower grip and route-specific road edges; touge routes use narrow paved roads and mountain elevation. These new mountain layouts are original regional-inspired loops, not exact road or fictional-course reproductions. Each course has its own layout, length, elevation, and banking. The Nordschleife winds through linked hairpins, technical S-bends, long sweepers, and short and extended straights; its start gate sits in a turning section rather than on a long start/finish straight. Rolling elevation, steep crests and dips, and curvature-driven banking shape the roads; grade changes acceleration, camber changes lateral load, and the car/camera follow road pitch. Lap completion requires a forward crossing of the start gate after covering most of a circuit, so the grid launch cannot immediately trigger the flag.

The separate drag-racing mode offers twelve standing-start events across GT3, GT4, GTE, Hypercar, Supercar, Sports Car, Rally, LMGT3, LMP2, Touring, and Cup classes. Distances range from an eighth-mile dash to a one-mile top-speed run. Select an eligible class car, stage for the countdown, then race three same-class rivals down the dedicated strip; throttle, braking, engine setup, vehicle condition, race timing, event-specific personal-best records, results, and prize payouts are handled independently of circuit laps.

The garage has a free, per-car adjustable setup: ECU, intake, exhaust, camshaft, fuel, ignition, boost and cooling; tire compound, pressure and width; springs, dampers, anti-roll bars, ride height, camber and toe; front/rear differential type and lock, RWD/FWD/AWD torque split, final drive, gear spacing and clutch; brake bias, pressure and pad compound; plus front/rear aero load and wing tilt. Open, clutch LSD, Torsen LSD, and welded differentials have distinct wheel-speed coupling and torque-transfer behavior. Compare before/after horsepower and torque, estimated 0–60/0–100 mph times, and the aero balance's understeer/oversteer tendency while previewing changes. Select 4–8 speed automatics or manuals, CVT, or 6–8 speed DCT, then adjust the ratios individually. Manual transmissions shift with E/Q; setups and ratios save separately for every car. Aero balance changes axle grip at speed and aero drag affects acceleration and top speed. The speedometer defaults to mph and can be switched to km/h in Settings.

Steering acts on the front tires through a speed-sensitive steering lock and a per-wheel tire-force/yaw model; steering authority stays available off the road while tire grip fades progressively across the shoulder. Front and rear axles each model tire load, combined cornering/drive-force limits, and differential behavior. Open differentials split drive evenly and are limited by the weaker tire; clutch and Torsen limited-slip units transfer torque according to their lock/bias; welded units couple wheel speed and add bounded scrub under power in a turn. Player and AI acceleration are both limited by engine power at speed and tire traction, and differential forces do not inject a destabilizing yaw moment. This remains a simplified approximation without individual wheel-spin states. Braking and cornering also share tire grip, so pushing too fast through a corner can still cause a slide; the track does not guide the car through turns. Space applies the handbrake and reduces rear grip; Shift deploys installed NOS for a short acceleration boost, with charge consumed and saved per car. Races use distinct, same-class rivals, limit grid size to the selected class roster, award position-based prizes, and finish with a chequered flag. The game also includes chase, high, close, and hood cameras with a tighter high-speed follow, engine audio, lap timing and a locally saved best lap, corner callouts, a track minimap, barriers, forest scenery, and a responsive HUD.

The circuit is an original 3D interpretation inspired by the Nordschleife and its named corners, not a survey-accurate track map. Elevation and banking are procedural approximations, and handling is simulator-inspired but simplified for keyboard and touch play; this is not a tire, suspension, or telemetry-accurate Assetto Corsa replacement.

# Neon Run — 3D Car Racing Game

A playable third-person highway racer made with HTML, CSS, ES modules, Three.js and Vite. The scene and cars are real-time 3D; the default car meshes are generated in code, and GLTF/GLB loading is available for custom Blender exports.

## Requirements

- Node.js 20.19+ or 22.12+ (Vite 6 requirement)
- npm
- VS Code (recommended)

## Run in VS Code

1. Open the `car_racing_game` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite (normally `http://localhost:5173`).

Do not open `index.html` directly from disk. Vite serves the ES modules and dependencies.

## Production build

```powershell
npm run build
npm run preview
```

The optimized static site is written to `dist/`.

## Android app

Capacitor packages the Vite build as a native Android app. Install Android Studio
with its Android SDK, then run:

```powershell
npm run android:sync
npm run android:open
```

In Android Studio, select an emulator or connected device and run the `app`
configuration. After changing web code, run `npm run android:sync` again to
build the site and copy it into the Android project. The Android application ID
is `com.neonrun.racer`.

## Controls

### Desktop

- **A / D** or **← / →**: steer
- **W / ↑**: accelerate (the car also cruises automatically)
- **S / ↓**: brake
- **Space**: jump over road barriers
- **Shift**: use nitro while held; release to recharge
- **Esc**: pause/resume

### Mobile

Use the large left/right, brake, accelerate, jump and nitro buttons at the bottom of the screen. Touch controls support simultaneous steering and throttle.

## Game features

- Sports-car meshes with reflective paint, alloy wheels, animated suspension, headlights, brake lights, spoiler and nitro exhaust flames
- Rotating 3D garage preview with six paint choices, four wheel finishes and coin-funded engine, speed, handling and nitro upgrades
- Infinite-feeling textured road with recycled markings, trees, mountains, buildings, roadside lights and signs
- Day, night, rain and fog presets with speed-line and camera-shake boost effects
- Smooth third-person steering, acceleration, braking, jumping and finite nitro
- Traffic, jumpable barriers, spinning bronze/silver/gold coins, collision and pickup particles
- Countdown, pause/resume, sound controls, achievements, level rewards, local leaderboard and results screen
- Distance, score, coin multipliers and distance-based difficulty/levels
- Persistent best score, total coin wallet, upgrades, environment, car choice, achievements and sound preference in `localStorage`
- Responsive touch UI and reduced-motion styling

Run the focused game-system tests with `npm test`.

## Project layout

```text
index.html
style.css
package.json
src/
  main.js
  game.js
  scene.js
  camera.js
  player.js
  physics.js
  controls.js
  traffic.js
  obstacles.js
  collision.js
  score.js
  audio.js
  ui.js
  levels.js
  storage.js
  upgrades.js
  progression.js
tests/
  game-systems.test.js
vite.config.js
assets/
  models/
  textures/
  audio/
  images/
```

### Custom Blender models

Export a car from Blender as `.glb` (glTF 2.0) with the car facing the model's forward direction. `src/player.js` exports `loadGlbModel(url)`, which resolves to the loaded Three.js scene and rejects with a descriptive error if loading fails. The built-in procedural car remains the reliable default; place custom GLB files in `assets/models/` and load them from the game code as needed.

## Troubleshooting

- **`npm` is not recognized:** install a current Node.js LTS release, restart VS Code, and reopen its terminal.
- **Port 5173 is occupied:** use the alternate local URL Vite prints, or run `npm run dev -- --port 5174`.
- **Blank page or module errors:** run the server from the project root and check the browser developer console. Do not use `file://`.
- **No sound:** click **START RACE** first; browsers require a user gesture before Web Audio can play. Check the in-game sound toggle and device volume.
- **Best score or settings do not persist:** allow site storage for the local Vite origin. Private browsing may disable persistent storage.
- **Slow mobile rendering:** close other tabs/apps and reduce browser workload; the renderer caps device pixel ratio and shadow-map resolution for mobile performance.

## Validation

Run `npm test` and `npm run build` to check the game systems and production bundle. In the browser, try the six garage paints and upgrades, switch weather presets, start a run, use steering and nitro, collect differently valued coins, pause/resume, and restart from the results screen.

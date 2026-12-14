# VR Time-Lapse Preview Plan

Date: 2026-12-15
Status: Implemented locally (Phases 1–4 complete; on-device Quest verification and tuning pending)

## Goal

Bring the desktop `zstarview` (`v2.7.x`) hold-to-preview time-lapse feature to `zstarview-vr` across both Desktop mode and WebXR (`immersive-vr`) mode.

While the user holds a dedicated trigger, time advances rapidly into the future from the current timestamp so the user can observe diurnal motion, star trails, solar-system motion, daylight/twilight transitions, and Earth-guide day/night progression. Releasing the trigger immediately restores live time and the normal scene.

Unlike desktop `zstarview` (which uses a fixed-view 2D fisheye canvas and a 2D afterimage buffer), `zstarview-vr` renders an all-sky 3D sphere with continuous head tracking and stereo eyes. A screen-space 2D afterimage buffer would smear and induce motion sickness as soon as the user moves their head, so trails must be represented as true 3D sky-sphere geometry.

---

## Confirmed Functional Specification

### 1. Scope

- Supported in both **Desktop mode** and **VR (`immersive-vr`) mode** across all bundled viewing sites.
- Fully offline and self-contained using existing bundled assets (no external network requests).
- Temporary preview only: releasing the trigger always returns immediately to live current time (`new Date()`).

### 2. Triggers and Lifecycle

- **Desktop mode**:
  - Hold unmodified **`F`** (`keydown` with `!event.repeat` and no `Ctrl` / `Shift` / `Alt` / `Meta` modifier) to start; `keyup` to stop.
  - Existing arrow-key camera movement remains available during the hold, because 3D trails stay consistent under camera rotation.
- **VR mode**:
  - Hold a controller **grip button** (`squeezestart` / `squeezeend`) on either controller.
  - Existing trigger input (`selectstart` / `selectend`) remains dedicated to the Center Label Ring Panel controller-pointing mode and does not conflict with grip.
  - Track active gripping controllers in a set so pressing both grips and releasing one keeps time-lapse running until all grips are released.
  - Head tracking remains completely active so the user can freely look around the sky and horizon while time advances.
- **Start guards**:
  - Do not start before mandatory startup assets finish loading.
  - Do not start while a VR runtime warning splash is shown.
- **Safe automatic exit**:
  - Desktop: stop automatically on `window` `blur`, `document` `visibilitychange` (hidden), or XR session transition.
  - VR: stop automatically on gripping controller `disconnected`, `sessionend`, or XR session teardown.

### 3. Time Progression and Trail Window (Provisional Defaults)

All speed, trail-length, and budget parameters will be centralized in one configuration object so they can be tuned cleanly after on-device headset testing.

- **Direction**: Forward in time only, anchored at the real wall-clock time $t_{\text{start}}$ when the hold begins.
- **Initial time scale**: **500x** (1 real second = 8m 20s virtual time ≈ 2.08° diurnal rotation; 24 virtual hours ≈ 2m 53s real time).
  - Matches desktop `zstarview` and avoids excessive vection compared to 1000x. May be adjusted (e.g., 300x–400x) after Quest comfort evaluation.
- **Initial steady-state trail window**: **6 virtual hours (≈ 90°)** with an exponential **90-minute (~22.5°, ~10.8 s real time at 500x) half-life** for both stars and solar-system bodies.
  - Trails decay by true elapsed age rather than normalizing the current short span to 0, so short holds keep their starting point clearly visible while long holds fade smoothly out to ~90°.
  - Keeping stars and solar-system bodies on the same virtual window keeps the scene visually consistent. Solar-system trail length remains independently configurable if longer planetary arcs prove helpful on-device.
- **Exit behavior**: Immediately restore live `new Date()`, clear solar-system trail history, hide trail geometry, and restore normal layers and atmosphere texture.

### 4. Celestial Bodies, Trails, and Labels

- **Star bodies**:
  - Keep existing `starMeshes` (`Vmag <= 7.0`) visible and rotate them every frame using `equatorialRotation` for $t_{\text{now}}$ (zero extra CPU geometry cost).
- **Star trails**:
  - **Magnitude cutoff**: Layers **`L0–L5` (`Vmag <= 5.40`, 2,355 stars)** directly from the already-loaded `public/data/stars-data-base.bin` without changing the binary format.
  - **Geometry and rendering**: Single draw call using `THREE.LineSegments` (36 segments per star ≈ 169,560 vertices) in equatorial local space with a dedicated `ShaderMaterial`, rotated by `equatorialRotation`.
    - Vertex shader rotates each star's equatorial unit vector backward around the equatorial +Y axis (celestial pole) by `progress * uTrailAngleRad`, where `progress` runs from `0.0` (head at $t_{\text{now}}$) to `1.0` (tail).
    - Fragment shader applies a non-linear fade from head to tail and uses each star's B-V color and magnitude-derived brightness.
    - Per-frame CPU update is limited to the `uTrailAngleRad` uniform and the mesh quaternion.
- **Solar-system bodies (Sun, Moon, Mercury through Pluto)**:
  - Update position, Moon phase (`uSunDirection`), and apparent scale every frame at $t_{\text{now}}$ using `astronomy-engine`.
  - Render trails as 3D centerlines only (matching desktop `zstarview`) backed by a per-body time-series ring buffer covering the active virtual trail window, with head-to-tail alpha fading.
  - Bodies and trails remain rendered below the horizon (`alwaysVisible: true`), matching existing `zstarview-vr` behavior.
- **Solar-system labels**:
  - **Keep the existing minimal presentation**: do not show always-on world-space labels for the Sun, Moon, or planets during time-lapse. Rely on existing markers and colored trails while the VR Center Label Ring Panel is temporarily hidden.

### 5. Atmospheric Sky (Adaptive Fallback)

The normal `128×64` (`viewSteps: 32`, `sunSteps: 12`) worker atmosphere update is too slow to keep up with 500x solar motion (~2°/s).

- **Preserve normal texture**: When time-lapse starts, stash the current normal `atmosphereTexture` without disposing it.
- **Coarse worker updates during time-lapse**:
  - Request reduced-resolution, reduced-step grids from `src/sky/atmosphere-worker.js` (provisional defaults: `32×16`, `viewSteps: 10`, `sunSteps: 6`).
  - Trigger updates when Sun altitude changes by `>= 1.5°` or Sun azimuth changes by `>= 3.0°` (skip updates in deep night when Sun altitude `< -18°`).
  - Ignore stale worker responses via request ID tracking.
- **Automatic fallback**:
  - Measure worker round-trip time; if it exceeds a time budget (provisional: `80 ms`) for 2 consecutive updates, or if the worker is unavailable/errors, switch for the remainder of that time-lapse session to the existing `proceduralSky()` shader in `skyMaterial` (`uAtmosphereReady = 0.0`), which updates every frame at 0 ms CPU cost.
- **Immediate restore**: On exit, invalidate any in-flight time-lapse worker request, dispose only temporary time-lapse atmosphere textures, and immediately rebind the stashed normal `atmosphereTexture`.

### 6. Layer Handling During Time-Lapse

| Category | Layers | Behavior during time-lapse |
| --- | --- | --- |
| **Dynamic with $t_{\text{now}}$** | `starMeshes`, star trails | Rotate via `equatorialRotation` and update `uTrailAngleRad` every frame |
| | Sun, Moon, planets, solar-system trails | Recompute positions/Moon phase and append trail samples every frame |
| | Gaia diffuse sky (`gaiaBackground`) | Update `uWorldToEquatorial` and `uSunAltitude` every frame |
| | Earth guide (lower hemisphere + coastlines) | Update `uSunDir` every frame so Earth's day/night terminator and city lights animate smoothly |
| | Ecliptic line (`eclipticLine`) | Rotate via `equatorialRotation` every frame (see §Architecture) |
| | Atmospheric sky (`skyMaterial`) | Coarse worker updates with automatic fallback to `proceduralSky()` |
| **Kept static (reference frame)** | Terrain ridges, water lines, building roofs (`terrainGroup`) | Remain visible and anchored; provides a stationary horizon reference to reduce VR motion sickness |
| | Horizon ring & ticks, cardinal labels, zenith/nadir, celestial poles, celestial equator, never-rises boundary | Remain visible without per-frame geometry rebuilds |
| **Temporarily hidden** | Asterisms (ambient lines, highlight lines, labels) | Hidden to prevent visual clutter against star trails |
| | Deep-sky objects (`dsoGroup`, hover outlines, labels) | Hidden |
| | Pointer hover circles (`pointerHoverCircles`) | Hidden; hover ray checks skipped |
| | VR Center Label Ring Panel & Target Rings | Hidden to avoid rapid flicker as bodies move across the view center |

### 7. HUD (American English)

Consistent with `docs/specification.md` §10, all HUD text uses American English.

- **Displayed content**: Current virtual date/time, elapsed offset from $t_{\text{start}}$, and time scale, e.g.:
  - `2026-12-15 21:30  +03h 15m (x500)`
- **Desktop HUD**:
  - Add a dedicated time-lapse indicator row inside `#hud` shown while time-lapse is active.
  - Update the desktop usage hint to mention `Hold F for time-lapse`.
- **VR HUD**:
  - Display a lightweight, head-following peripheral mini HUD (`THREE.Sprite`) only while time-lapse is active, positioned below the central gaze (~18°–22° downward) so it does not obstruct the sky or horizon.
  - Redraw its `CanvasTexture` only when the formatted display string changes (once per virtual minute, ~8 Hz at 500x, or capped at a minimum interval) to avoid unnecessary texture uploads.

---

## Proposed Architecture

### 1. Prerequisite Optimization: Reference Lines

Currently in `src/main.js`, `updateSolarSystemMarkers()` calls `rebuildReferenceLines()` and rebuilds `neverRisesBoundary` on every update (~960 `Astronomy.Horizon()` calls and geometry reallocations). Before running per-frame time-lapse updates:

- Build `celestialEquatorLine` and `neverRisesBoundary` once at startup (they are time-invariant in local horizontal coordinates for a fixed observer).
- Build `eclipticLine` once in equatorial coordinates and rotate it with `equatorialRotation` alongside the star field.

### 2. Module Layout

To avoid growing `src/main.js` further (as noted in `docs/design.md` §8–9), isolate time-lapse concerns into dedicated modules:

- `src/timelapse/session.js`
  - Centralized `TIMELAPSE_CONFIG` defaults (scale, trail window, magnitude layer cutoff, atmosphere budget, HUD refresh cadence).
  - Three.js-free session state: virtual clock progression, steady-state trail angle calculation, per-body solar-system ring-buffer management, and ASCII HUD formatting.
- `src/timelapse/trails.js`
  - Star-arc `BufferGeometry` + `ShaderMaterial` builder consuming loaded `L0–L5` layer buffers.
  - Solar-system centerline trail renderer backed by `session.js` samples.
  - VR peripheral mini HUD sprite builder and throttled text updater.
- `src/main.js`
  - Thin integration layer: Desktop `F` and VR `squeeze` input handlers, safety exit hooks, animation loop time-lapse branch, layer visibility toggles, and atmosphere texture stash/restore.

---

## Phased Implementation Plan

1. **Phase 1 — Reference-line cleanup & pure session engine**:
   - Refactor `eclipticLine`, `celestialEquatorLine`, and `neverRisesBoundary` to eliminate per-update rebuilds.
   - Implement `src/timelapse/session.js`.
2. **Phase 2 — Desktop time-lapse & 3D trails**:
   - Implement `src/timelapse/trails.js` (GPU star arcs for `L0–L5` and solar-system ring-buffer trails).
   - Wire Desktop `F`-hold lifecycle, per-frame astronomical updates, layer visibility toggles, and Desktop `#hud` indicator in `src/main.js`.
3. **Phase 3 — Adaptive coarse atmosphere & fallback**:
   - Add coarse worker request path, consecutive-over-budget guard with automatic `proceduralSky()` fallback, and normal texture stash/restore on exit.
4. **Phase 4 — VR grip control & VR mini HUD**:
   - Wire controller `squeezestart` / `squeezeend` / `disconnected` and `sessionend` handling.
   - Add the head-following peripheral VR mini HUD.
5. **Phase 5 — On-device tuning & documentation**:
   - Profile and visually verify on Quest-class hardware, tune `TIMELAPSE_CONFIG` defaults as needed.
   - Update `docs/specification.md`, `docs/design.md`, `README.md`, `README-ja_JP.md`, and `release-notes.md` once shipped.

---

## On-Device Verification and Tuning Checklist

- [ ] Comfort and vection check at 500x speed in immersive VR (evaluate whether 300x–400x feels better).
- [ ] Visual balance of the 6-hour (~90°) max trail window and 90-minute half-life for both stars and solar-system bodies.
- [ ] Density, brightness, and frame-time impact of `L0–L5` (2,355 stars) star trails at Quest stereo resolution.
- [ ] Coarse atmosphere worker round-trip time and visual transition smoothness when falling back to `proceduralSky()`.
- [ ] VR peripheral mini HUD placement, scale, and readability without obstructing horizon or zenith viewing.
- [ ] Edge cases: dual-grip press and single-grip release, controller disconnect during hold, Desktop tab switch/window blur during hold, and entering/exiting VR cleanly.

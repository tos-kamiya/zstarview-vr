# zstarview-vr Design

## 1. Overview

`zstarview-vr` is a Vite-based browser application built primarily with Three.js and `astronomy-engine`.

Its architecture is intentionally simple:

- one browser entry point
- one large orchestration module for runtime behavior
- a small set of extracted feature modules
- build-time scripts that convert raw astronomy data into runtime-friendly assets

The current design is optimized for a prototype that must run both on desktop and in WebXR VR, while keeping deployment simple enough for static hosting.

## 2. Technology Choices

- `Vite`
  - development server and production bundling
- `three`
  - scene graph, rendering, WebXR integration, textures, geometry, materials
- `astronomy-engine`
  - astronomical coordinate and solar-system calculations
- plain JavaScript ES modules
  - no framework layer, no state management library

This keeps the runtime dependency surface small and makes the app easy to host as static assets.

## 3. Top-Level Structure

### 3.1 Entry and UI Shell

- [index.html](/home/toshihiro/playground/zstarview-vr/index.html)
  - defines the canvas, HUD container, status region, and VR button
  - loads the application through `src/main.js`

### 3.2 Main Runtime Module

- [src/main.js](/home/toshihiro/playground/zstarview-vr/src/main.js)
  - owns scene creation, global state, asset loading, astronomical updates, input handling, and the render loop

This file is the orchestration center of the application.

### 3.3 Extracted Feature Modules

- [src/sky/gaia-background.js](/home/toshihiro/playground/zstarview-vr/src/sky/gaia-background.js)
  - bundled Gaia texture loading and Galactic-coordinate background material
- [src/timelapse/session.js](/home/toshihiro/playground/zstarview-vr/src/timelapse/session.js)
  - pure time-lapse configuration defaults, virtual time progression, solar-system trail ring buffers, HUD formatter, and adaptive budget guard
- [src/timelapse/trails.js](/home/toshihiro/playground/zstarview-vr/src/timelapse/trails.js)
  - GPU vertex-shader star-arc trails (`L0–L5`), preallocated spherical ribbon trails for solar-system bodies, and the peripheral VR time-lapse HUD
- [src/asterisms/catalog.js](/home/toshihiro/playground/zstarview-vr/src/asterisms/catalog.js)
  - static asterism definitions
- [src/asterisms/runtime.js](/home/toshihiro/playground/zstarview-vr/src/asterisms/runtime.js)
  - resolves source IDs into runtime star objects and produces runtime asterism objects
- [src/asterisms/render.js](/home/toshihiro/playground/zstarview-vr/src/asterisms/render.js)
  - ambient and highlighted line rendering plus label anchor updates

### 3.4 Generated and Static Data

- [src/generated/famous-stars-data.js](/home/toshihiro/playground/zstarview-vr/src/generated/famous-stars-data.js)
  - generated named-star and asterism-support data
- `public/data/*.bin`
  - star field binary assets
- `public/data/dso.csv`
  - deep-sky object source catalog loaded directly at runtime
- `public/data/gaia-dr4-colour-2048x1024.png`
  - bundled Gaia DR4 diffuse all-sky display texture in Galactic coordinates
- `public/data/gaia-dr4-colour-manifest.json`
  - texture projection, source, credit, and license metadata

## 4. Build-Time Data Pipeline

The application relies on preprocessing scripts so runtime loading stays simple and cheap.

### 4.1 Star Data Generation

- [scripts/generate-stars-data.mjs](/home/toshihiro/playground/zstarview-vr/scripts/generate-stars-data.mjs)

Input:

- `data/stars.csv`

Outputs:

- `public/data/stars-data-base.bin`

Responsibilities:

- parse RA, declination, magnitude, and color data
- transform equatorial coordinates into Cartesian vectors
- derive sprite color and brightness from star properties
- keep stars through Vmag 7.0 and partition them into render layers
- pack layer metadata and float payloads into a compact binary format

### 4.2 Famous Star Data Generation

- [scripts/generate-famous-stars-data.mjs](/home/toshihiro/playground/zstarview-vr/scripts/generate-famous-stars-data.mjs)

Input:

- `data/stars.csv`

Output:

- [src/generated/famous-stars-data.js](/home/toshihiro/playground/zstarview-vr/src/generated/famous-stars-data.js)

Responsibilities:

- extract rows with non-empty star names
- preserve source IDs needed for runtime selection and highlighting
- collect required stars for asterism resolution

### 4.3 Build Hooks

`package.json` uses `predev` and `prebuild` hooks to regenerate derived assets before starting Vite or building production output.

This design ensures that a clean checkout can be built without a separate manual data-preparation step.

## 5. Runtime Architecture

### 5.1 Initialization Sequence

The runtime entry point is `bootstrap()` in `src/main.js`.

High-level flow:

1. load the base star binary
2. load the DSO catalog
3. update astronomical state for the fixed Tokyo observer
4. prepare VR capability and button behavior

This ordering makes startup deterministic and ensures the HUD can report a meaningful failure state when a mandatory asset cannot be loaded.

### 5.2 Scene Organization

The Three.js scene is composed from a few conceptual groups.

- sky sphere
  - background dome centered on the viewer
- Gaia sphere
  - translucent Galactic-coordinate texture, behind stars and celestial objects
- star meshes
  - one mesh per generated star layer
- solar-system group
  - planets, Sun, Moon, labels, asterism lines, and interaction target rings
- DSO group
  - deep-sky markers and labels
- sky-guide group
  - horizon ring and ticks, cardinal labels, zenith/nadir, celestial poles, equator, ecliptic, and never-rises boundary

In both desktop and XR rendering, the sky and celestial groups are repositioned around the current camera so the user remains visually centered inside the celestial sphere.

### 5.3 State Model

The application mostly uses module-level mutable state in `src/main.js`.

Examples:

- current observer and active location
- XR session and controller references
- hovered asterism star

This is simple and direct, but it also means state ownership is centralized rather than encapsulated in domain-specific controllers.

### 5.4 Sky Coordinates and Moon Phase

The Gaia map is sampled after converting the world direction through the current world-to-equatorial transform and the fixed J2000 ICRS-to-Galactic rotation. Its equirectangular texture uses Galactic longitude increasing to the left. The background follows the observer position without translation parallax and shares one material between both XR eyes.

The atmospheric layer is calculated by `src/sky/atmosphere.js` and generated by `src/sky/atmosphere-worker.js` in bounded asynchronous chunks. The main thread uploads each completed 128×64 grid as a shared `DataTexture`; updates retain the previous texture until the replacement is ready. The model uses AOD550=0.15 and observer height 0 m. A display gain keeps daylight colour from overwhelming the star field, and the Gaia layer uses low opacity so the atmospheric gradient remains visible beneath it. The sky shader samples by local azimuth and `sin(altitude)`. Quest profiling and desktop-reference comparisons are pending, so the gain, opacity, resolution, and refresh intervals are provisional.

Below the geometric horizon, the same sky shader calls the Earth guide in
`src/sky/earth-guide.js`. Each direction intersects a unit sphere a second time
from the observer's position on its surface. The shader transforms that
intersection to Earth-fixed coordinates for map sampling and uses the surface
normal and the local Sun direction to determine daylight. It composites the
tinted surface and lights over the dark sky background. Both XR eyes and the
desktop camera use the same material and textures.

Night-side coastlines are 1 px line segments, as in the desktop guide, not a
texture channel. Near the horizon the projection stretches the far surface
sideways by about 1/sin|altitude|, which would widen a texture-painted line.
At load time each coastline is densified to 0.5° great-circle steps, and every
vertex is placed in its apparent direction inside the sky sphere. The vertices
keep their surface points, so a fragment shader applies the same Sun-dependent
night weight, horizon fade, and 500–800 km near-observer fade as the sky
shader. Their peak opacity is 0.6, higher than the desktop's 0.2, because a
1 px line in VR is much thinner in angle than the desktop outline.

The Moon is a small plane tangent to its sky direction. Its local axes follow projected celestial north and east; a shader evaluates the spherical terminator against the projected Sun direction. The scene update uses one timestamp for Sun, Moon, planets, phase, and atmosphere inputs. The timestamp is current time. A 1.8 multiplier enlarges the computed angular diameter for readability.

Guide geometry is grouped independently from Gaia, asterisms, and DSO visibility. The never-rises boundary follows declination `latitude - 90°` in the northern hemisphere and `latitude + 90°` in the southern hemisphere. At the equator the non-rising region contracts to a celestial pole, so no boundary line is drawn.

### 5.5 Data Loading Strategy

The Gaia texture is optional and loaded from the site's bundled `public/data` asset. Failure leaves the base sky available and is reported in the status area.

### Star Catalog

- Start with the bundled binary for stars through Vmag 7.0.
- Apply the same limit to named-star and asterism anchor objects.

### DSO Catalog

- Loaded from CSV at runtime.
- Parsed into runtime objects used for markers, hover outlines, and labels.

### 5.6 Coordinate and Astronomy Pipeline

The runtime uses multiple coordinate transformations.

- `astronomy-engine` computes horizon coordinates and solar-system state from the current observer and time
- utility functions convert:
  - RA/Dec to altitude and azimuth
  - altitude and azimuth to Three.js world vectors
  - world vectors to screen-space positions for label layout

This separation is important because astronomical calculations operate in sky coordinate systems, while rendering and label placement operate in scene or screen space.

### 5.7 Input Model

### Desktop Input

Arrow keys adjust camera yaw and pitch. Holding the unmodified `F` key runs the temporary time-lapse preview.

### VR Input

Head movement controls the view. Holding a controller trigger makes object
identification follow the controller's pointing direction. Holding a controller
grip (`squeeze`) runs the temporary time-lapse preview.

### 5.8 Render Loop Responsibilities

The animation loop in `src/main.js` performs incremental updates.

Core responsibilities:

- refresh solar-system marker positions on a fixed interval
- keep celestial groups centered around the active viewer
- update pointer hover circles
- update hover labels for DSO, famous stars, and asterisms
- refresh label layout
- update or dismiss the VR splash
- render through the shared Three.js scene

The loop uses `safeCall()` wrappers around many operations to isolate runtime errors and report them to the HUD instead of crashing the entire frame.

## 6. Feature Module Design

### 6.1 Gaia Background

`createGaiaBackground()` in `src/sky/gaia-background.js` owns the locally bundled texture and Galactic-coordinate sampling shader. The shared background mesh is centered on the viewer and placed behind the stars. The renderer uses one texture and material for both XR eyes.

### 6.2 Asterism Runtime and Rendering

The asterism feature is split into definition, resolution, and rendering stages.

- catalog
  - static edge definitions using source IDs
- runtime resolution
  - converts source IDs into references to runtime star objects
- renderer
  - builds ambient and highlighted line groups on demand and controls highlight rotation

This design keeps authored asterism definitions independent from scene-object creation.

## 7. Error Handling and Fallbacks

The application uses pragmatic fallback behavior rather than strict failure.

- location lookup failure falls back to Tokyo
- unsupported WebXR disables the VR button and updates status text
- non-fatal frame update errors are surfaced through runtime warnings rather than terminating rendering

This is appropriate for a user-facing exploratory viewer where partial functionality is preferable to a hard stop.

## 8. Design Tradeoffs

### 8.1 Strengths

- low dependency count
- static-host friendly deployment model
- clear separation between generated assets and runtime logic
- extracted modules for the most interaction-heavy subsystems
- straightforward debugging because most state is visible in one place

### 8.2 Current Limitations

- `src/main.js` still carries many responsibilities and is the main complexity hotspot
- state is mostly global within the module rather than encapsulated
- there is no formal domain model for stars, DSO, labels, and interactions
- testing infrastructure is not currently part of the repository workflow
- some features still depend on timing-based coordination inside the render loop

## 9. Suggested Future Refactoring Directions

If the project continues to grow, the next reasonable decompositions would be:

- separate asset loading and caching into a loader module
- isolate label layout into its own subsystem
- isolate solar-system body updates into a dedicated controller
- separate desktop camera behavior from XR session behavior
- introduce a small application-state layer instead of further expanding module-global variables

These changes are not required for the current prototype, but they would reduce the maintenance pressure concentrated in `src/main.js`.

## 10. Center Label Ring Panel Design

The center label ring panel is now part of the VR label architecture.

### 10.1 Design Goal

The runtime still uses world-space `THREE.Sprite` labels for existing scene labels, but VR now adds a second label presentation path for center-adjacent objects.

The goal is to keep the immediate target area readable without forcing all labels to remain attached to the sky at all times.

### 10.2 Implemented Architecture

The runtime now uses a two-layer label model in VR:

- world label layer
  - existing scene-anchored labels
- center ring panel layer
  - a separate HUD-oriented ring panel for center-adjacent labels

This is implemented inside `src/main.js` rather than in a separate module, but the responsibilities are already split into candidate collection, center classification, and panel rendering helpers.

### 10.3 Scope Boundaries

Current VR ring-panel coverage:

- Sun
- Moon
- planets
- famous or named stars that already have runtime label sprites

Still excluded:

- asterism labels
- asterism highlight rendering
- DSO label routing
- named-star menu selection and guidance
- desktop panel rendering

### 10.4 Candidate Data Model

`collectLabelLayoutCandidates()` now builds a shared candidate list before final placement.

The current candidate data includes fields such as:

- `kind`
- `sprite`
- `hudSprite`
- `baseVisible`
- `priority`
- `targetWorldPosition`
- `targetWorldDirection`
- `isSelected`
- `isHighlighted`
- runtime-computed center classification state

This candidate layer is what made it possible to add VR center-panel routing without rewriting each feature's astronomy or hover logic.

### 10.5 Center Classification

Center classification is based on angular distance from a reference direction.

Current behavior:

- ordinary VR viewing uses the headset forward direction
- while a controller trigger is held, the active controller ray direction becomes the reference direction
- hysteresis thresholds are applied for entering and leaving the center zone

This avoids the earlier flicker that would happen if panel eligibility were tied directly to momentary label visibility.

### 10.6 VR Panel Representation

The implemented panel is a lightweight Three.js HUD group:

- a transparent ring mesh
- lightweight inner and outer outlines
- dedicated HUD label sprites
- target rings rendered back on the sky for affected objects

The panel is positioned in front of the viewer at a configurable distance and scaled so that apparent size remains roughly stable when the distance is adjusted.

When a controller trigger is held, the panel position shifts from head-forward to controller-forward so the panel follows the pointer target area.

### 10.7 Label Placement Strategy

The current placement algorithm is intentionally simpler than the original draft.

Implemented behavior:

1. collect eligible candidates
2. classify center candidates from angular distance
3. route eligible VR candidates to the panel
4. if exactly one panel label is active, place it at the top of the ring
5. if multiple labels are active, compute a local centroid in panel space
6. place labels by angle relative to that centroid
7. enforce a minimum angular separation

This design reduces unnecessary label motion compared with direct view-angle tracking.

### 10.8 Solar-System Marker Changes

The solar-system presentation was also adjusted together with the ring panel:

- The Sun uses a crosshair-style gauge marker; the Moon uses a white-and-black phase disc
- planets use their existing marker plus a crosshair-style gauge marker
- Sun, Moon, and planet labels are no longer treated as always-on world labels
- those labels are shown through the center ring panel when relevant

This matches the broader intent of making the central sky view cleaner while preserving a strong target marker.

### 10.9 Current Limitations

- The panel system still lives in `src/main.js` rather than an extracted label-layout module.
- There is no guide-line rendering from panel labels to sky targets.
- The panel currently uses simple sprite-based HUD labels rather than a more formal text layout system.
- No desktop implementation exists yet.
- Priority-based hiding is still minimal; the current approach mainly relies on scope restriction and angular separation.

### 10.10 Tradeoffs

- Mixing world-space labels with HUD-space labels increases state-management complexity.
- Pointer-driven center targeting improves intentional selection but adds another source of label-state transitions.
- Very transparent panel styling keeps the panel unobtrusive, but also means the panel shape is intentionally subtle.
- Keeping asterisms and DSO out of the panel reduced integration risk and kept the current implementation tractable.

## 11. Time-Lapse Preview Design

Time-lapse preview is split between pure session state in `src/timelapse/session.js`, Three.js trail and VR HUD rendering in `src/timelapse/trails.js`, and thin lifecycle/loop integration in `src/main.js`.

### 11.1 Reference-Line Optimization

For a fixed observer, the celestial equator and never-rises boundary are time-invariant in local horizontal coordinates and are now built once at startup. The ecliptic line is built once in equatorial coordinates and rotated with `equatorialRotation`, removing per-update horizon recomputation.

### 11.2 3D Trail Rendering

- **Star trails (`L0–L5`)**: Built once after loading `stars-data-base.bin` as a single `THREE.LineSegments` draw call (36 segments per star) in equatorial coordinates. Its vertex shader advances each star's right ascension by `+progress * uTrailAngleRad` around the celestial pole so the arc traces the star's past path while rotating with `equatorialRotation` at zero per-frame CPU geometry cost. The fragment shader applies true-age exponential half-life decay (`exp2(-ageAngle / uHalfLifeAngleRad)`) with sRGB output conversion so short holds preserve the trail tail back to the start point.
- **Solar-system trails**: Built as preallocated spherical ribbon meshes (10 bodies: Sun, Moon, and `planetDefs`) using `tangent × radial` side vectors so ribbons face the viewer in both desktop and stereo XR without per-frame allocations.

### 11.3 Adaptive Coarse Atmosphere

When time-lapse begins, the normal `atmosphereTexture` is preserved without disposal and in-flight normal worker requests are invalidated. Time-lapse requests coarse grids (`32×16`, `viewSteps: 10`, `sunSteps: 6`, single chunk) whenever Sun altitude or azimuth moves past threshold (skipped in deep night `< -18°`). `AdaptiveBudgetGuard` monitors round-trip latency and falls back to `proceduralSky()` (`uAtmosphereReady = 0.0`) after consecutive over-budget updates or worker errors. Exiting time-lapse invalidates pending worker responses, disposes temporary time-lapse textures, and immediately restores the preserved normal texture.

### 11.4 Peripheral VR Mini HUD

In VR, `createVrTimelapseHud()` positions a `CanvasTexture` sprite ~20° below the headset forward gaze at 2.4 m so virtual time and elapsed offset remain readable without blocking the sky. Canvas redraws occur only when the formatted minute text changes.

# zstarview-vr Specification

## 1. Purpose

`zstarview-vr` is a browser-based sky viewer that renders stars and related celestial overlays for both:

- immersive WebXR VR sessions
- desktop browser sessions

The application lets users inspect the sky from registered viewpoints and view the Gaia background, guides, asterisms, and deep-sky objects.

## 2. Supported Modes

The application provides two presentation modes.

### 2.1 VR Mode

- Entered through the `Enter VR` button when the browser and device support `immersive-vr`.
- Intended for headsets such as Meta Quest class devices.
- The user looks around naturally by moving their head.

### 2.2 Desktop Mode

- Available in any supported desktop browser even without WebXR support.
- Uses a normal monoscopic view.

## 3. User Goals

The application supports the following primary user tasks.

- Observe the sky from Tokyo.
- Inspect stars, the Sun, the Moon, and major planets.
- View deep-sky object markers and labels.
- View named asterism overlays.

## 4. Startup Behavior

On startup, the application:

1. loads the base star dataset
2. loads the deep-sky object catalog
3. initializes the display and status text
4. enables VR entry if the environment supports WebXR immersive VR

If any mandatory base asset fails to load, the application reports the failure in the status area and does not complete initialization normally.

## 5. Observing Location

The root path opens the default observer near Tokyo Station. The lower-case
`/matsue/`, `/jungfraujoch/`, `/sydney/`, `/mtfuji/`, `/sagradafamilia/`,
`/taipei101/`, `/manarola/`, `/atlanta/`, `/uyuni/`, `/tokyotower/`,
`/izumo/`, `/bliss/`, `/marinabay/`, `/burjkhalifa/`, `/westminster/` and
`/maunakea/` paths under the
application base open the Matsue Station, Jungfraujoch, Circular Quay, Sydney,
Lake Yamanaka (Mt. Fuji view), Sagrada Família, Barcelona, Taipei 101
Observatory, Manarola, Atlanta, Georgia, Salar de Uyuni, near Tokyo Tower,
Izumotaisha-mae Station, Bliss Hill, Marina Bay, near Burj Khalifa,
Westminster Bridge and Maunakea viewpoints. Every
site uses the current time and its own bundled terrain data. Water and roof
data are bundled where the scans find any; the Salar de Uyuni site has neither
and shows no water lines, roofs, or their credits. Ground-level sites observe
from 3 m above the local DEM; the Taipei 101 Observatory observes from 385 m,
the 382 m deck plus 3 m. The desktop zstarview uses 1.7 m; the higher eye
spreads out the nearby lines that would crowd the horizon in VR.

## 6. Magnitude Limit

The star field and named-star labels use stars through visual magnitude 7.0.
The viewer uses the same settings when opened with legacy query strings.

## 7. Rendered Content

The application renders the following content categories.

### 7.1 Stars

- The bundled star dataset is rendered as layered point clouds.
- Brighter and fainter stars differ in sprite scale and opacity.
- Famous named stars are available for labels and asterism hover interactions.

### 7.2 Solar System Bodies

- Sun
- Moon, rendered as a white disc with a black unilluminated region
- Mercury
- Venus
- Mars
- Jupiter
- Saturn
- Uranus
- Neptune

These bodies are rendered with dynamic positions derived from astronomical calculations.

### 7.3 Deep-Sky Objects

- Loaded from a CSV catalog at runtime.
- Displayed as markers and labels when the DSO display option is enabled.

### 7.4 Asterisms

- Always available as an ambient line overlay when enabled.
- When the user points at a relevant famous star, the matching asterism is highlighted.
- If multiple asterisms share the same star, the highlighted overlay rotates among them over time.

### 7.5 Reference Markers and Lines

- horizon ring and tick marks
- cardinal-direction labels, drawn at half the size of other sky labels
- zenith and nadir markers
- ecliptic line
- celestial equator line
- north and south celestial-pole markers
- never-rises boundary, omitted where it collapses to a point at the equator

### 7.6 Diffuse Background and Moon Phase

- `Diffuse sky` displays the locally bundled Gaia DR4 equirectangular Galactic-coordinate map behind stars and other celestial objects. It fades with solar altitude. If it fails to load, the application continues without the layer and reports the failure.
- The Moon phase uses a spherical terminator lit from the calculated Sun direction. The rendered disc is 1.8 times its physical angular diameter for readability. It uses no image service or lunar surface texture.
- Solar-system positions and phase share one observation timestamp per update.

### 7.7 Atmospheric Sky

- The sky uses the desktop project's RGB spherical-atmosphere model, sampled into a 128×64 texture in a Web Worker.
- AOD550 is fixed at 0.15. The atmosphere uses the selected site's elevation and is clipped at the geometric horizon.
- Completed textures are shared across desktop and XR eyes. Worker failure leaves the procedural sky available.
- Texture resolution and update intervals are provisional until Quest profiling and desktop-reference comparison are complete.

### 7.8 Earth Guide

- The guide shows the far surface of Earth below the geometric horizon. It shades sunlit land and oceans and fades in coastlines and city lights on the night side.
- The guide starts 5° below the geometric horizon and fades in over the next 1°. It uses the same observer and solar direction in desktop and XR.
- Coastlines are drawn as thin lines of constant screen width, so they do not widen near the horizon.
- The land and night-light textures and the coastline data are bundled. A missing land texture leaves the dark background visible. A missing night-light texture leaves the land, ocean, and coastline rendering available. Missing coastline data leaves the rest of the guide available.

### 7.9 Terrain Ridge

- Thin lines show the terrain ridge of each distance band around the observer in desktop and VR. The bundled 360° profiles use a fixed opacity regardless of terrain overlap. The global main ridge, which joins the highest apparent angle at any distance, is not drawn.
- Each ridge vertex keeps its apparent direction and is placed at the scene distance of its band's midpoint, not at the distance of its peak sample, so each band forms an arc of constant depth. The terrain stays fixed at the initial viewer position in VR, so head movement gives nearby and distant ridges different parallax.
- The geometric horizon remains available if the terrain profile cannot be loaded.

### 7.10 Water Lines

- Sites with water data show nearby coastlines, inland water boundaries, and sea arcs in blue. The data is precomputed within 10 km of the observer at 3 m above the local DEM.
- Water vertices share the terrain scene origin and distance mapping in desktop and XR. Sea arcs follow the cached sea-mask samples and leave gaps over land.

### 7.11 Building Roofs

- Sites with roof data draw roof surfaces and their outlines for up to 500 buildings within the 2.5 km scan. Rank buildings by apparent size using the desktop candidate score on the outer ring.
- Use detailed PLATEAU roof surfaces on buildings at least 40 m high when available. Otherwise use the footprint at roof height. Water, terrain and roofs share the same observation point and 3D distance scale.

## 8. VR Interaction

### 8.1 Entering and Exiting VR

- The `Enter VR` button starts an `immersive-vr` session when supported.
- While VR is active, the button changes to `Exit VR`.
- Exiting VR restores desktop mode.

### 8.2 VR Splash

When entering VR, the application shows a short splash in front of the user that includes location information.

## 9. Desktop Interaction

The desktop camera starts facing north at Tokyo Station, north at 5° altitude
at Matsue Station, and east at 5° altitude
at Jungfraujoch and Circular Quay, Sydney, southwest at 5° altitude at
Lake Yamanaka, southeast at 5° altitude at the Sagrada Família, northeast at −5° altitude
at the Taipei 101 Observatory, at 140° azimuth, 5° altitude at Manarola, and southwest at 5° altitude at
Atlanta, and northeast at 5° altitude at Salar de Uyuni. The left and right arrow keys change
azimuth. The up and down arrow keys change pitch, which is limited to 85°
above and below the horizon. Holding the unmodified `F` key runs the temporary
time-lapse preview while keeping arrow-key camera movement available.

On entering VR, the direction the headset faces takes the current desktop
azimuth; pitch follows the headset. Recentering the headset applies the
desktop azimuth again to the new forward direction.

## 10. Status and Feedback

The application provides a HUD, in American English, with:

- application title
- the viewing site and magnitude limit, such as "Current sky over Salar de
  Uyuni · Stars to magnitude 7"
- a usage hint for the arrow keys, `F`-key time-lapse hold, and VR grip button (middle finger) time-lapse hold
- an `Enter VR` / `Exit VR` action button
- a temporary time-lapse indicator showing virtual date/time, elapsed offset, and scale while active
- status text

Status text is used for:

- current mode
- active location
- star count and magnitude limit when VR is ready
- runtime errors such as unsupported VR or failed asset loading

## 11. Asset and Browser Requirements

### 11.1 Runtime Requirements

- a modern browser with ES module support
- WebGL support
- WebXR support for immersive VR use

## 12. Current Scope

The viewer opens directly into the sky. Desktop camera controls and passive
head or controller pointing support exploration.

## 13. Center Label Ring Panel

The VR runtime includes a center label ring panel for reducing label clutter near the current target area.

### 13.1 Purpose

When important labeled objects gather near the center of the current VR view, in-scene labels can overlap and become difficult to read.

The center label ring panel preserves the exact center region by moving selected labels onto a transparent donut-shaped HUD panel.

### 13.2 User-Facing Behavior

- When eligible celestial objects enter the center target zone, the application shows a transparent donut-shaped panel in front of the user.
- The central hole remains clear so that the user can inspect the target area itself.
- Eligible objects inside the center target zone use ring-panel labels instead of ordinary in-scene labels.
- If no eligible object is inside the center target zone, the panel is hidden.
- While the user is holding a VR trigger, the center target zone and the panel position follow the controller pointing direction instead of the head-forward direction.

### 13.3 Current Scope

The current implementation covers:

- Sun
- Moon
- planets
- named stars that already have runtime labels

The current implementation does not change:

- asterism labels or asterism highlight behavior
- deep-sky object label behavior
- menu-based named-star search and directional guidance
- desktop mono label behavior

### 13.4 Placement Rules

- Eligibility is determined by angular distance from the active center reference direction.
- In ordinary VR viewing, the center reference direction is the user's forward view direction.
- While a controller trigger is held, the center reference direction becomes that controller's pointing direction.
- If exactly one label is placed on the panel, it is shown at the top of the ring to avoid unnecessary motion.
- If multiple labels are placed on the panel, their placement is based on their directions relative to the local centroid of the candidate group.
- A minimum angular separation is enforced so labels do not collapse into each other on the ring.

### 13.5 Solar-System Marker Behavior

- The Sun uses a crosshair-style gauge marker; the Moon uses a white-and-black phase disc.
- Planets are drawn with their existing marker plus an additional crosshair-style gauge marker.
- Sun, Moon, and planet labels are no longer shown as always-on in-scene labels.
- Those labels appear on the center ring panel when the corresponding object enters the center target zone.

### 13.6 Named Star Behavior

- Named stars can appear on the center ring panel when they enter the center target zone in VR.
- Pointing at a named star no longer forces its normal label to appear by itself.
- Named stars remain available for labels and asterism highlighting; persistent menu selection is not provided.

### 13.7 Visual Behavior

- The panel is intentionally very transparent and visually lightweight.
- The panel itself is head-facing, but its position can move from head-forward to controller-forward while a trigger is held.
- The panel is scaled to preserve a roughly stable apparent size even when its distance from the viewer is adjusted.
- The target zone is visually supported by additional rings around the corresponding target objects in the sky.

### 13.8 Non-Goals and Current Constraints

- No redesign of the asterism system
- No DSO migration into the center ring panel
- No desktop implementation of the ring panel at this time
- No guide-line rendering from ring labels back to the sky objects at this time
- No user-exposed configuration UI for the ring geometry or thresholds at this time

## 14. Time-Lapse Preview

Both Desktop mode and VR (`immersive-vr`) mode support a temporary hold-to-preview time-lapse.

### 14.1 Triggers and Lifecycle

- **Desktop mode**: Hold the unmodified `F` key (`!event.repeat`, no `Ctrl` / `Shift` / `Alt` / `Meta` modifier) to start; release `F` to return immediately to live time. Arrow-key camera movement remains enabled during the hold.
- **VR mode**: Hold a controller grip button (middle finger; `squeezestart` / `squeezeend`) on either controller. Holding both grips and releasing one keeps time-lapse active until all grips are released. Head tracking remains active. Entering VR also shows a brief splash hint naming the grip button (middle finger) control.
- Time-lapse does not start before mandatory startup assets finish loading or while a VR runtime warning splash is active.
- Time-lapse ends automatically on desktop window blur or tab hide, on gripping controller disconnect, on XR session start/end, or when a VR runtime warning splash appears.

### 14.2 Time Progression and Trails

- Time advances forward only from the real start timestamp at an initial **500x** scale (provisional pending on-device Quest tuning).
- Star bodies remain rendered through `Vmag <= 7.0`.
- Star trails are rendered as 3D equatorial arcs for layers **`L0–L5` (`Vmag <= 5.40`, 2,355 stars)** with true-age exponential half-life decay (provisional **90-minute** virtual half-life / **6-hour** maximum window, ~90°).
- Sun, Moon, and planet positions, lunar phase, and apparent scale update every frame; their trails are rendered as 3D centerlines over the same virtual window, including below the horizon.
- Solar-system labels retain the minimal presentation: no always-on world labels are added during time-lapse.

### 14.3 Atmosphere, Layers, and HUD

- During time-lapse, the normal atmosphere texture is preserved in memory while coarse, reduced-step atmosphere grids are requested from the worker on solar movement thresholds. If worker responses exceed budget or fail, the session falls back automatically to the procedural sky shader; releasing the trigger restores the preserved normal atmosphere texture immediately.
- Gaia diffuse sky, the Earth guide (day/night shading, city lights, and night-side coastlines), and the ecliptic line update continuously with the virtual timestamp.
- Terrain ridges, water lines, building roofs, horizon ring and ticks, cardinal labels, zenith/nadir, celestial poles, celestial equator, and the never-rises boundary remain visible as a stationary reference frame.
- Asterisms, deep-sky objects, pointer hover circles, and the VR Center Label Ring Panel are hidden while time-lapse is active and restored on exit.
- While active, virtual date/time, elapsed offset, and time scale (for example `2026-12-15 21:30  +03h 15m (x500)`) are shown in the desktop HUD and on a lightweight head-following peripheral HUD below the central view in VR.

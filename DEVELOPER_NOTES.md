# Developer Notes

## Requirements

- Node.js 18+ (recommended: 20+)
- npm

## Project Structure

- `src/`: app source code
- `src/main.js`: app bootstrap and top-level render/update orchestration
- `src/sky/gaia-background.js`: Gaia texture loading and Galactic-coordinate background material
- `src/sky/atmosphere.js` and `src/sky/atmosphere-worker.js`: RGB scattering model and chunked all-sky texture generation
- `src/asterisms/catalog.js`: imported asterism definitions
- `src/asterisms/runtime.js`: source-id to runtime-star resolution for asterisms
- `src/asterisms/render.js`: ambient/highlight asterism line rendering
- `data/stars.csv`: input star catalog
- `public/data/dso.csv`: input deep-sky-object catalog (OpenNGC-derived)
- `public/data/gaia-dr4-colour-2048x1024.png`: bundled Gaia DR4 diffuse sky texture
- `public/data/gaia-dr4-colour-manifest.json`: Gaia texture projection and attribution metadata
- `scripts/generate-stars-data.mjs`: generator for the base star binary
- `scripts/generate-famous-stars-data.mjs`: generator for `src/generated/famous-stars-data.js`
- `src/generated/`: generated files (can be deleted safely)
- `src/generated/famous-stars-data.js`: generated famous-star / asterism source-id dataset
- `dist/`: build output

## Build (when `src/generated/` does NOT exist)

You can build from a clean state without `src/generated/`.

1. Install dependencies:

```bash
npm install
```

2. Build:

```bash
npm run build
```

The build generates `public/data/stars-data-base.bin` and
`src/generated/famous-stars-data.js` from `data/stars.csv`, then builds the app
into `dist/`. The runtime reads `public/data/dso.csv` directly.

## Local Development

```bash
npm run dev
```

`npm run dev` also regenerates star data files via `predev`.

## Atmosphere Model

The VR sky model is ported from the desktop project's RGB spherical-atmosphere calculation. It uses a fixed AOD550 of 0.15, observer height 0 m, 32 view steps, 12 Sun-path steps, and an initial 128×64 texture. The solar radiance RGB, twilight multiple-scattering RGB, and night ambient floor match the desktop calibration (zstarview 3a85a529, 2026-11-22). The display step also follows the desktop sky disc: a gain of 0.3 (the desktop default sky opacity) and a luminance blend of 0.18 × 0.3^1.5 (about 0.03). The earlier VR-only values were a gain of 0.16 and a fixed blend of 0.18, which kept the sky more subdued under the star field. The Gaia alpha is 0.12 with a brightness multiplier of 1.0 (raised from 0.5 when switching from EDR3 to the dimmer DR4 map). The texture is generated in a module worker and shared across desktop and XR rendering. Twilight updates start at 15-second intervals and other updates at 60 seconds. These are initial settings; profile Quest worker time, memory, upload time, and frame impact before selecting production settings. Reference colour comparisons and headset validation are pending.

## Gaia Background Asset

The Gaia DR4 all-sky texture is served from `public/data/gaia-dr4-colour-2048x1024.png`; the runtime does not download it from an external service. It is an equirectangular map in Galactic coordinates. Preserve `gaia-dr4-colour-manifest.json` with the image when replacing or regenerating the asset.

Credit: ESA/Gaia/DPAC, with acknowledgements to Sandro Moreira, Andre Moitinho (Faculty of Sciences of the University of Lisbon), and Gaia Archive Visualisation Service (GAVS). The source metadata records CC BY-SA 3.0 IGO or ESA Standard Licence. The local map was copied from the desktop project's packaged 2048×1024 output without an additional display-mapping pass.

## Earth Guide Assets

`public/data/earth-guide-land.png` is a grayscale land-coverage mask, and
`public/data/earth-guide-coastlines.json` stores the coastlines as lon/lat
polylines without the antimeridian and south-pole closure edges. Both come
from the desktop project's LOD 3 simplification of public-domain
[Natural Earth 1:110m land polygons](https://www.naturalearthdata.com/about/terms-of-use/).
The coastlines are drawn as 1 px lines rather than sampled from a texture, so
their width does not stretch with the far-surface projection near the horizon.
Regenerate both from the repository root; the mask requires Pillow:

```bash
python3 scripts/generate-earth-guide-map.py \
  ../zstarview/src/zstarview/data/earth_guide_land_110m_lod3.json \
  public/data/earth-guide-land.png
python3 scripts/generate-earth-guide-coastlines.py \
  ../zstarview/src/zstarview/data/earth_guide_land_110m_lod3.json \
  public/data/earth-guide-coastlines.json
```

`public/data/earth-guide-night-lights-2025.png` is a byte-for-byte copy of
the desktop project's `earth_guide_night_lights_2025.png`. This product was
made utilizing VIIRS nighttime lights data produced by the Earth Observation
Group, Payne Institute for Public Policy, Colorado School of Mines. The
desktop project averaged the 2025 annual VNL v2.2 `average_masked` data to
0.05°, combined 75% mean and 25% maximum radiance at 0.1°, and converted
the result to a logarithmically scaled, quantized PNG for display.
[EOG source data](https://eogdata.mines.edu/products/vnl/) ·
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ·
[EOG licensing notice](https://eogdata.mines.edu/files/EOG_products_CC_License.pdf)

## Terrain Ridge Asset

`public/data/terrain-ridge-tokyo.json` contains the highest apparent terrain
angle every 0.5° of azimuth, globally for the main ridge and within each
desktop distance band for the secondary ridges. The scan uses a 3 m observer height above the
local DEM and terrain roughly 1–128 km away. The first kilometer is omitted
because nearby structures in the elevation model can dominate the skyline.
The generated profile contains modified Copernicus DEM GLO-90 data produced
using the desktop project's cached tiles. The four unavailable tiles in this
Tokyo scan lie over the Pacific and use sea-level elevation.
[Copernicus DEM source and licensing](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

Each altitude sample has a matching ground distance in meters. The renderer
draws only the distance-band layers, not the main ridge. It places each layer
at the midpoint of its band, found from the layer's peak distances and the
desktop band edges (0.25, 0.5, 1, 2, … 128 km), and maps that distance to a
scene radius of `12 × sqrt(distance in km)` meters. The 1–128 km bands thus
sit at scene depths of roughly 15–118 m. Water lines and roofs keep their real
distances.
The terrain is anchored at the viewer pose on entry to XR.

Regenerate from the repository root using the desktop project's Python
environment with Rasterio installed and the local Copernicus DEM cache:

```bash
../zstarview/.venv/bin/python scripts/generate-terrain-ridge.py \
  35.681236 139.767125 public/data/terrain-ridge-tokyo.json \
  --cache ~/.cache/zstarview/copernicus-dem
```

## Water Line Asset

`public/data/water-lines-tokyo.json` contains observer-relative altitude,
azimuth and distance in meters for coastlines, inland water boundaries, and
sampled sea and inland water surface arcs. The export uses the desktop project's
cached OpenStreetMap inland polygons, OSM Water Polygons coastline and sea-mask tiles, and Copernicus DEM
GLO-90 for the observer and inland water elevations. The source water data
and bundled derived water lines are © OpenStreetMap contributors under the
[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
[OpenStreetMap attribution](https://www.openstreetmap.org/copyright) ·
[OSM Water Polygons](https://osmdata.openstreetmap.de/data/water-polygons.html)

The exporter includes inland surface arcs in newly generated assets. Older
assets without `inlandRings` remain readable and can be regenerated to add them.

Run the exporter in the desktop Python environment with the desktop coastline,
sea-mask, inland-water, and Copernicus DEM caches available:

```bash
../zstarview/.venv/bin/python scripts/generate-water-lines.py \
  public/data/water-lines-tokyo.json --cache ~/.cache/zstarview
```

## Building Roof Asset

`public/data/building-roofs-tokyo.json` contains roof rings in local east,
north and height-above-observer coordinates, in meters. It was generated
from the desktop project's prepared Tokyo PLATEAU CityGML cache and
Copernicus DEM GLO-90, using a 3 m eye height. The renderer triangulates
the rings and batches the fills and outlines. The data is a processed
derivative of the 3D City Model from Project PLATEAU, Ministry of Land,
Infrastructure, Transport and Tourism, Japan. See the
[PLATEAU site policy](https://www.mlit.go.jp/plateau/site-policy/).

```bash
../zstarview/.venv/bin/python scripts/generate-building-roofs.py \
  public/data/building-roofs-tokyo.json --cache ~/.cache/zstarview
```

## Viewing Sites

See [Adding a Viewing Site](docs/adding-a-viewing-site.md) for the full
workflow.

`src/locations.js` defines the default viewpoint and the registered lowercase
paths. Vite copies the built entry page to each registered path so GitHub Pages
can serve direct links and reloads.

Tokyo Station's elevation is the bilinear Copernicus DEM ground at the point
(11.06 m) plus the 3 m eye height.

Marina Bay, near Burj Khalifa, Westminster Bridge and Maunakea use the
coordinates and headings embedded in their respective desktop gallery PNGs.
Their DEM ground elevations are 1.02 m, -0.65 m, 1.01 m (from capture
metadata), and 4188.55 m respectively; each adds a 3 m eye height. Terrain
uses the 1,000 m cutoff except Maunakea, which uses 60 m for nearby slopes.
Water uses scopes `earth_+01.2881_+103.8590_r16.00`,
`earth_+25.1970_+055.2741_r16.00`,
`earth_+51.5074_-000.1278_r16.00`, and
`earth_+19.821_-155.468_r128.00`; the latter two use `--inland-only`.
Maunakea also uses `--include-distant-sea` to export sea-surface arcs out to
the altitude-dependent water scan radius, beyond the 10 km coastline scan.
Roofs use the Overture building and building-part caches for each 2.5 km scan.
Maunakea has 24 roof polygons. The two missing Singapore-area DEM tiles were
unavailable from Copernicus when checked.

Izumotaisha-mae Station uses the position, ground elevation (5.57 m) and
heading embedded in `../zstarview/docs/images/screenshot-izumo.png`. Its ridge
uses the 1,000 m cutoff, and water uses scope `earth_+35.3932_+132.6871_r16.00`
and coastlines. The Overture 2.5 km scan contains three roof polygons; PLATEAU
catalogue coverage for Izumo was unavailable. The 3 m eye height differs from
the desktop capture's 1.7 m.

Bliss Hill uses the coordinates and heading in
`../zstarview/docs/images/screenshot-bliss.png`, with bilinear DEM ground
25.58 m plus the 3 m eye height. Its ridge uses the 1,000 m cutoff, inland
water uses `earth_+38.2486_-122.4108_r32.00`, and roofs use the Overture
building and building-part caches for the 2.5 km scan.

Jungfraujoch uses the position, height and desktop heading embedded in
`../zstarview/docs/images/screenshot-jungfraujoch-nc.png`. Its ridge scan
starts at 60 m to include the nearby mountain slopes. Its inland-water lines
use the desktop cache scope `earth_+46.5476_+007.9790_r64.00` with
`--inland-only`. Its building roofs use the two prepared Overture Maps
building and building-part tile directories for the 2.5 km scan. The roof
data is derived from [Overture Maps Buildings](https://docs.overturemaps.org/guides/buildings/)
under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

Circular Quay, Sydney uses the position, height and desktop heading embedded in
`../zstarview/docs/images/screenshot-sydney.png` (ground 5.88 m plus the 3 m
eye height). Its ridge scan uses the default 1,000 m cutoff. The DEM tiles
missing from the 128 km scan (S34–S36 E152 and S36 E151) cover open sea, so
their sea-level fill is correct. Its water lines include OSM coastlines and use
the desktop cache scope `earth_-33.8614_+151.2107_r16.00`. Its building roofs
use the two prepared Overture Maps building and building-part tile directories
for the 2.5 km scan, under the same Overture Maps and ODbL terms as above.

Lake Yamanaka (Mt. Fuji view) uses the coordinates and desktop heading embedded
in `../zstarview/docs/images/screenshot-mtfuji-nc.png`. That capture was made
from bare coordinates and records no ground height, so the elevation is the
bilinear Copernicus DEM ground at the point (983.42 m) plus the 3 m eye
height. The ridge scan uses the default 1,000 m cutoff; a 60 m cutoff changes
the profile by less than 0.03°. Copernicus publishes no N34 E140 tile, an
open-sea cell, so its sea-level fill is correct. Its inland-water lines use the
desktop cache scope `earth_+35.4197_+138.9001_r64.00` with `--inland-only`.
Its roofs use the prepared Overture Maps building and building-part tile
directories; only 8 buildings fall within the 2.5 km scan.

Sagrada Família, Barcelona uses the coordinates and desktop heading embedded in
`../zstarview/docs/images/screenshot-sagradafamilia.png`. As with Lake
Yamanaka, the elevation is the bilinear DEM ground (40.81 m) plus the 3 m eye
height. The ridge scan uses the default 1,000 m cutoff; to the southeast the
main ridge is the sea horizon. Copernicus publishes no N40 E001 or N40 E002
tile, both open-sea cells, so their sea-level fill is correct. Its water lines
include OSM coastlines and use the desktop cache scope
`earth_+41.4041_+002.1738_r32.00`. Its roofs use the prepared Overture Maps
building and building-part tile directories for the 2.5 km scan.

Taipei 101 Observatory uses the coordinates and desktop heading embedded in
`../zstarview/docs/images/screenshot-taipei.png`. The desktop resolved that
capture from the tower name, so the coordinates are the tower dataset's and
the observation height is its 382 m `viewpoint_height_m` plus 3 m. All three
exporters ran with `--eye-height 385`, and the registry entry sets the same
`eyeHeightM`. The DEM ground is 10.53 m. Copernicus publishes no N23 E122,
N25 E120, N26 E121 or N26 E122 tile, all open sea. No coastline lies within the
10 km water scan, so the water lines use `--inland-only` with the desktop cache
scope `earth_+25.0340_+121.5645_r82.40`. The tower-dataset point is about 47 m
from the tower's centre, so several Taipei 101 building parts do not contain
it and would surround the viewer. The roof export uses `--exclude-within-m 50`
to drop them; the desktop capture does not exclude them, but they lie outside
its northeast view. Its roofs use the prepared Overture Maps building and
building-part tile directories for the 2.5 km scan.

Manarola uses the coordinates and desktop heading embedded in
`../zstarview/docs/images/screenshot-manarola.png`. The elevation is the DEM
ground (12.06 m) plus the 3 m eye height. Its ridge scan starts at 60 m, as
at Jungfraujoch: with the default 1,000 m cutoff, the hillsides 180–700 m
north-east to south-east of the village drop out and the ridge there is up to
8° lower than in the desktop capture. Its water lines include OSM coastlines
and use the desktop cache scope `earth_+44.1076_+009.7255_r16.00`. Its roofs
use the prepared Overture Maps building and building-part tile directories;
339 buildings fall within the 2.5 km scan.

Atlanta, Georgia uses the coordinates and desktop heading embedded in
`../zstarview/docs/images/screenshot-atlanta.png`. The elevation is the DEM
ground (304.24 m) plus the 3 m eye height. The terrain is nearly flat, so the
ridge scan keeps the default 1,000 m cutoff; a 60 m cutoff adds only up to
1.5° of nearby DEM relief. No coastline lies within the 10 km water scan, so the
water lines use `--inland-only` with the desktop cache scope
`earth_+33.6601_-084.4102_r64.00`. Its roofs use the prepared 2.5 km Overture
Maps building and building-part tile directories.

Matsue Station corresponds to `../zstarview/docs/images/screenshot1.png`, the
main image of the desktop README. That capture has no embedded metadata. Its
on-screen HUD gives the position, 松江駅 at 35.4641778, 133.0628539 with
5.3 m ground, and the heading, north at 5°. The elevation is the DEM ground
(5.31 m) plus the 3 m eye height. The ridge scan uses the default
1,000 m cutoff. Copernicus publishes no N35 E131, N36 E131 or N36 E134 tile, all
open sea. No coastline lies within the 10 km water scan, so the water lines use
`--inland-only` with the desktop cache scope `earth_+35.4642_+133.0629_r16.00`.
The roofs use the prepared PLATEAU tiles for Matsue (municipality code 32201).

Salar de Uyuni uses the position, height and desktop heading embedded in
`../zstarview/docs/images/screenshot-uyuni.png` (ground 3,653.5 m, which the
DEM matches, plus the 3 m eye height). The ridge scan uses the default
1,000 m cutoff. Over the salt flat the horizon is about 5 km away, and the
highest ridge, about 2° at 43 km to the north-north-west, is Tunupa. The
observer sits in the middle of the salt flat, so the water scan (desktop cache
scope `earth_-20.2043_-067.5150_r128.00`) finds no water within 10 km and the
prepared 2.5 km Overture tiles hold no buildings. The registry sets `water`,
`roofs` and `roofSource` to `null`, and the site shows neither layer nor their
credits.

### Location thumbnails

The README location tables use 240×240 JPEG thumbnails in
`docs/images/thumb-<slug>.jpg`, shown at 120 px. Each is a headless Chrome
capture of a scratch copy of the built site. The copy hides `#hud` with an
injected style rule. To show the site at night regardless of when you capture
it, it can also load a small script, before the application bundle, that
replaces `Date` with a subclass offset to a fixed timestamp. The application
reads the observation time only from `Date` on the main thread, so no
application change is needed:

```bash
google-chrome --headless=new --use-gl=angle --use-angle=swiftshader \
  --enable-unsafe-swiftshader --hide-scrollbars --window-size=1920,1080 \
  --virtual-time-budget=20000 --screenshot=raw-<slug>.png \
  http://localhost:<port>/zstarview-vr/<slug>/
```

The capture is cropped to the 840×840 box at (540, 120) and resized to
240×240. The Lake Yamanaka thumbnail uses the box at (860, 120) instead, so
that Mt. Fuji is centred. The Sagrada Família thumbnail uses the box at
(540, 0) so that the basilica's roof outline stays in frame. The Taipei 101
thumbnail uses the box at (540, 200) to show the roofs below the deck. The Manarola
thumbnail uses the box at (240, 120) to include the hillside east of the village. The
Jungfraujoch, Sagrada Família and Manarola thumbnails were captured with the
clock fixed at 2026-11-28 18:00 UTC, and the Atlanta and Salar de Uyuni
thumbnails at 2026-11-29 04:00 UTC; the others at their local night.

## Deployment

This repository is configured to publish to GitHub Pages via GitHub Actions.

Workflow file:

- `.github/workflows/deploy-pages.yml`

Behavior:

- pushing to the `main` branch triggers the Pages workflow
- the workflow runs `npm ci`
- the workflow runs `npm run build`
- the generated `dist/` directory is uploaded as the Pages artifact
- GitHub Pages deploys the artifact automatically

Recommended release flow:

1. Ensure your changes are committed on a branch.
2. Bump the version in `package.json` and `package-lock.json`, and add the
   matching entry to `release-notes.md`.
3. Run a local production build:

```bash
npm run build
```

4. Review the generated output if needed.
5. Merge or push the change to `main`.
6. Open the Actions tab on GitHub and confirm that `Deploy To GitHub Pages` succeeded.
7. Open the published site:

```text
https://tos-kamiya.github.io/zstarview-vr/
```

Post-deploy checks:

- Open the published URL and check the Tokyo sky and arrow-key camera movement.
- Try a legacy URL with `?maxMag=10&city=Matsue&view=fisheye180` and confirm it opens the same view.
- In Quest Browser, enter VR, look around, point at a bright star, and exit VR.

Notes:

- `vite.config.js` sets `base: '/zstarview-vr/'`, which must remain aligned with the GitHub Pages repository path.
- Do not publish by uploading `dist/` manually unless you are intentionally bypassing the GitHub Actions workflow.
- If `npm run build` changes generated assets, commit those generated files together with the source changes.

## Notes

- Do not run `vite build` directly if `src/generated/` is missing.
- Always use `npm run build` (or run the generator manually first).

## Generated File Policy

When changing the star catalog or generators, regenerate and commit the
affected star binary and named-star data with the source changes.
`data/stars.csv` combines the magnitude-split `stars_*.csv` catalog files from
zstarview, including the Hipparcos new reduction data. The renderer still filters
the star field to Vmag 7.0.

## Recent Updates

For the release history by version, see [release-notes.md](./release-notes.md).

### 2026-10-03

- Removed the named-star search page and its selected-target marker and guidance arc. Named-star data remains for labels and asterisms.
- Added the bundled Galactic-coordinate Gaia background and `Diffuse sky` toggle.
- Added a white-and-black Moon phase disc with a 1.8× angular-size readability multiplier.
- Added the `Sky Guides` toggle, celestial-pole markers, and the latitude-dependent never-rises boundary.
- Added the RGB atmosphere model and worker-backed sky texture; headset profiling and reference comparison remain pending.

### v0.8.0 (2026-03-06)

- **Asterism Overlay Import (zstarview-aligned)**:
  - Switched asterism definitions to HIP/source-id based paths to align with zstarview data.
  - Added/updated seasonal asterism set including Big Dipper and Little Dipper.
  - Hovering a famous star now resolves matching asterisms by source-id, with 3-second rotation when multiple matches exist.

- **Label Layout Stabilization (temporary baseline mode)**:
  - Disabled label-avoidance offset motion and easing logic for isolation/debugging baseline.
  - Labels are currently placed at their anchor positions without collision-driven movement.
  - Disabled pink label tint debug mode used during overlap diagnostics.

- **Documentation Updates**:
  - Updated both `README.md` and `README-ja_JP.md` with imported asterism behavior and lists.
  - Japanese README now includes Japanese names for imported asterisms.

### v0.5.0 (2026-03-01)

- **Planet Rendering Upgrade**:
  - Replaced planet cross markers with dynamic disk sprites.
  - Added bloom-like effects using radial gradients and `AdditiveBlending`.
  - Implemented magnitude-based scaling (dimmer planets appear smaller).
  - Added scaling clip at -1.5 magnitude to prevent oversized disks for bright planets like Venus.
- **Astronomy Engine Integration**:
  - Now dynamically calculates planet visual magnitude using `Astronomy.Illumination`.

- **Jump to Named Star (VR)**:
  - Added a VR menu panel accessible via the controller Menu button (or 'M' key on desktop).
  - Evolved the panel into a two-level VR menu with `Jump to Star` and `About`.
  - In VR, menu items are hovered by pointer and activated by trigger; the Menu button is reserved for showing/hiding the panel.
  - `Jump to Star` now distinguishes hovered preview from trigger-confirmed selection. Hover drives the preview only before the first star is confirmed; confirmed selection persists until the menu closes.
  - The target star is marked with a glowing circle, and a dynamic great-circle arc is rendered from the center of the user's field of view.
  - The menu panel appears offset to the left or right of the user's forward view depending on which controller opened it, and shows a visible pointer/menu intersection marker.

### v0.8.3 (2026-03-08)

- **Rendering Refactor**:
  - Split `Jump to Star` preview rendering out of `main.js` into `src/menu/star-preview.js`.
  - Split asterism ambient/highlight rendering out of `main.js` into `src/asterisms/render.js`.
  - Kept `src/main.js` focused on scene setup and cross-module orchestration.

- **Code Cleanup**:
  - Removed dead preview and label-layout constants left behind by earlier interaction changes.
  - Removed unused label collision/layout scaffolding that was no longer referenced by the simplified layout path.

### v0.9.0 (2026-03-08)

- **VR Menu Display Toggles**:
  - Added a `Display Options` page to the VR menu.
  - Added `Asterisms` and `DSO` toggles with `☑` / `☐` state indicators.
  - Wired toggles to runtime visibility so hidden layers also suppress their hover labels and highlight overlays.

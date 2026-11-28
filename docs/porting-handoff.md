# zstarview Feature Porting Plan and Handoff

## Adding a viewing site

This is the current handoff for adding locations to `zstarview-vr`. Tokyo
Station is the default. Jungfraujoch is the completed example. A new site uses
one lowercase slug at `/zstarview-vr/<slug>/`, directly under the application
base. Keep the existing root URL and links working. The scene uses the selected
site's coordinates and the current time. Keep the Vmag 6.0 limit and the
current VR sky-color settings.

### 1. Recover the observation point

Pick a capture from the desktop project's README or gallery. Read the PNG's
embedded `zstarview.export-image-metadata` to get the exact position, capture
height and initial desktop view. For example, from the VR repository root:

```bash
../zstarview/.venv/bin/python - ../zstarview/docs/images/screenshot-jungfraujoch-nc.png <<'PY'
import json
import sys
from PIL import Image

with Image.open(sys.argv[1]) as image:
    metadata = json.loads(image.info["zstarview.export-image-metadata"])
print(json.dumps({"place": metadata["place"]["resolved"], "view": metadata["hud"]["view"]}, indent=2))
PY
```

Use `lat_deg` and `lon_deg` at full precision. Set the location's
`elevationM` to the resolved ground elevation plus the applicable observer
height. Set `azimuthDeg` and `altitudeDeg` from the capture's view. The desktop
camera uses these initial angles. In XR the landscape is anchored to the
entry pose. The exporters default to a 1.7 m eye height above the DEM. For a
raised platform or tower capture, pass the platform height plus 1.7 m as
`--eye-height` to all three exporters and set the same value as the site's
`eyeHeightM` in `src/locations.js`; the runtime rejects assets whose height
differs. For a tower, also pass `--exclude-within-m` to the roof exporter if
parts of the tower itself fall outside the footprint check. Taipei 101 is the
example. Record any intentional differences from the capture.

### 2. Prepare the desktop caches

Use the Python environment for `../zstarview/` with Rasterio and Pillow.
Prepare the caches with the desktop app's normal data workflow and use the
same observer coordinates when generating the VR assets. The browser serves
these assets from the application itself.

- **Terrain** uses Copernicus DEM GLO-90 tiles in `copernicus-dem/`. Check
  the exporter's missing-tile messages. Fill the cache for missing land tiles
  before using the profile, since gaps are sampled as sea level.
- **Water** uses a covering inland-water scope from `water_overlay/` and, at
  coastal sites, cached coastline and sea-mask tiles. A snapshot can be
  centered nearby if it covers the new site's 10 km water scan. For inland
  sites, use `--inland-only`.
- **Roofs** use prepared PLATEAU tiles when available, or prepared Overture
  Maps building and building-part tiles. Supply each Overture `bldg/`
  directory containing `tile_index.json`. The exporter scans around the
  viewpoint up to 2.5 km and keeps up to 500 buildings by apparent size.
  Record the data source, transformations and applicable attribution before
  bundling the files. See [Developer Notes](../DEVELOPER_NOTES.md) for the
  existing source and license notices.

### 3. Generate the three site assets

The following example reproduces the Jungfraujoch assets. Substitute the new
slug, coordinates, cached water scope and roof directories when adding a
site. Keep all three files under `public/data/`.

```bash
site_id=jungfraujoch
site_lat=46.5475788
site_lon=7.9789741
site_cache="$HOME/.cache/zstarview"
site_python=../zstarview/.venv/bin/python
site_overture="$site_cache/overture_buildings"
export NUMBA_CACHE_DIR=/tmp/zstarview-vr-numba

"$site_python" scripts/generate-terrain-ridge.py \
  "$site_lat" "$site_lon" "public/data/terrain-ridge-$site_id.json" \
  --cache "$site_cache/copernicus-dem" --min-distance-m 60

"$site_python" scripts/generate-water-lines.py \
  "public/data/water-lines-$site_id.json" --cache "$site_cache" \
  --latitude "$site_lat" --longitude "$site_lon" \
  --inland-scope 'earth_+46.5476_+007.9790_r64.00' --inland-only

"$site_python" scripts/generate-building-roofs.py \
  "public/data/building-roofs-$site_id.json" --cache "$site_cache" \
  --latitude "$site_lat" --longitude "$site_lon" \
  --overture-dir "$site_overture/overture_building_lat46p5476_lon7p9790_r2p5km_h0p0m/bldg" \
  --overture-dir "$site_overture/overture_building_part_lat46p5476_lon7p9790_r2p5km_h0p0m/bldg"
```

For a city, the default ridge cutoff of 1,000 m keeps nearby structures in
the DEM from dominating the line. For an alpine site, a 60 m cutoff includes
nearby slopes. Coastal sites omit `--inland-only`. For PLATEAU, omit the
`--overture-dir` arguments and the exporter selects the matching prepared
PLATEAU tiles.

The three assets must identify the same latitude, longitude and eye height
as the site's registry entry. The terrain profile samples every 0.5° and carries distances for
the main and secondary ridges. Water and roof vertices use the same scene
distance transform as the terrain, `12 × sqrt(distance in km)` meters.
The water and roof exporters stop with an error when the scan finds no data.
If a site genuinely lacks water or buildings within the scan, set `water`, or
`roofs` and `roofSource`, to `null` in the registry. The loaders then skip that
layer, and the OpenStreetMap or roof credit is hidden. Salar de Uyuni is the
example. The terrain layer is always required.

### 4. Register and verify the site

1. Add the slug to `locationRoutes` in `src/locations.js`. Set the English
   name shown on the page, coordinates, elevation, desktop heading, asset
   filenames, and `roofSource` to `PLATEAU` or `Overture` to show the
   corresponding credit. Use `null` for a missing water or roof layer.
2. Add a row with a thumbnail, the direct link with the place name, and the
   latitude and longitude to the location tables at the top of both READMEs.
   Keep Tokyo Station first and order the other rows as in the desktop
   project's `docs/gallery.md`. Create the thumbnail as
   described under "Location thumbnails" in the developer notes. Record any new
   data source in the developer notes.
3. Run `npm run build` and `git diff --check`. Check that
   `dist/<slug>/index.html` exists. Vite creates it from the registry and
   writes shared bundle URLs under `/zstarview-vr/`.
4. Run `npm run preview`. Open the root URL and the new site URL directly
   and reload both. Verify the displayed site, the three site-specific
   requests in the browser's Network panel, and the initial desktop heading.
   Compare the skyline with the capture and look around the full 360°.
5. In Quest Browser, enter and exit XR. Look around and move your head
   sideways to check that near water and roofs move relative to distant
   ridges. Check for visible gaps, unstable outlines and frame-rate drops.
   Record which checks ran on the headset.
6. When publishing is requested, bump the package version, build, commit
   and push to `main`. Verify that GitHub Pages serves the new version and
   all three assets via the direct site URL, then verify the Tokyo Station
   root still opens.

## Earlier viewing-only release plan (2026-11-28)

This section preserves the original proposal. The procedure above reflects
the current implementation.

### Public behavior

- Display stars with `Vmag <= 6.0` using `stars-data-base.bin`. Remove `maxMag`,
  the loading and progress paths for tiers 7–10, and the associated VR splash.
  The desktop app defaults to 7.0. The VR limit is deliberately fixed at 6.0.
- Remove the search and display menus, their keyboard shortcuts, and their XR
  controller bindings. Keep desktop camera movement, XR entry and exit, head
  movement, and passive object labels. Reuse the existing celestial rendering.
- Offer a small list of named viewing sites through links such as `?site=matsue`
  in the English and Japanese READMEs. This is the sole public URL setting.
  Remove the free-form `city`, `country`, `lat`, `lon`, `timeOffsetMinutes`, and
  `view` settings. Use desktop mono and immersive XR. Update the sky for the
  selected site's current time. An absent or unknown site ID should open the
  default scene. Keep Tokyo as the fallback unless a bundled site is chosen as
  the new default during implementation review.

### Site data and landscape rendering

Start by evaluating Matsue Station for buildings and rooflines, the Lake
Yamanaka viewpoint toward Mount Fuji for the main ridge, and Jungfraujoch for
overlapping mountain ridges. The source images are in `../zstarview/README.md`
and `../zstarview/docs/gallery.md`. Recover each image's exact latitude,
longitude, observer height, and initial azimuth and altitude from the capture
settings before finalizing the presets. Confirm available building heights and
the source data's redistribution and attribution terms before bundling assets.

- Use the desktop project's Copernicus DEM processing to export the main
  terrain horizon and available secondary ridges as full 360° azimuth/altitude
  profiles. `../zstarview/src/zstarview/cli/export_image_layers.py` exposes the
  profiles and their distances. Preserve gaps and handle wraparound at north.
- Export a few nearby buildings as simplified local meshes with consistent
  ground and roof elevations. Export distant buildings as roofline polylines at
  their actual apparent elevations and hide segments occluded by terrain. Use
  the observer-centric geometry in
  `../zstarview/src/zstarview/urban_outline_layer.py` before the desktop viewport
  clips it. Evaluate PLATEAU where available and Overture for other coverage.
- Load the selected site's prepared assets from the same origin. Share the
  landscape scene between desktop and XR, and keep it tied to the selected
  observer as the viewer looks around. Keep the sky usable if a site asset fails.

### Earth guide and palette

- Enable the Earth guide by default. For each downward direction, intersect the
  ray from the observer with the far surface of the Earth. Sample land and ocean
  at that point and use its local solar altitude to blend daylight and twilight.
  Draw muted land and ocean fills on the day side and thin coastlines and city
  lights on the night side. Use the main terrain horizon where available and the
  geometric horizon otherwise. Match the desktop horizon fade, roughly 500 km
  near-observer exclusion, and reference opacity of 0.25.
- Reuse the Natural Earth-derived land geometry and the bundled, display-scaled
  EOG VIIRS night-light image `earth_guide_night_lights_2025.png`. Credit EOG and
  describe the conversion in the asset documentation. The desktop reference is
  `../zstarview/src/zstarview/render/earth_guide.py`.
- Adopt the fixed desktop palette from `../zstarview/src/zstarview/paths.py` for
  the horizon and cardinal labels, equator, ecliptic, asterisms, and Earth-guide
  land and ocean. Make ambient asterism strokes thinner than the current 3 px
  and draw each shared star pair once. Use the desktop's roughly 2 px and 0.10
  opacity as comparison values. Reduce the current 0.60 highlight opacity and
  tune both passes by appearance in Three.js on desktop and in XR.

### Implementation and acceptance

First simplify star loading and the viewing controls. Then add the preset
registry and validate the landscape export at Matsue before expanding to the
mountain sites. Integrate the Earth guide and palette into the shared scene.

- Check the 6.0 magnitude boundary, legacy query behavior, preset links and
  fallback, desktop looking controls, and XR entry, exit, and both eyes.
- Compare matched desktop captures for initial framing, ridge elevations,
  building placement, and colors. Look all the way around each site in XR to
  check north wraparound, occlusion, and the rendering cost on a headset.
- Check the antipode at nadir, the day/night transition with internal fixed
  timestamps, night lights on the dark side, and clipping below the terrain.
- Update both READMEs, `docs/specification.md`, `docs/design.md`, and
  `DEVELOPER_NOTES.md` as the implementation lands. Record the capture inputs,
  generation steps, asset sources, redistribution terms, and validation results.

## October porting record

Date: 2026-10-03

Status: Phases 1–4 were implemented locally after the follow-up implementation request. Build, desktop, and headset validation remain pending. No publishing or deployment was performed. The atmosphere model remains a proposed future workstream.
Documentation language: English, following repository policy.

## Objective and agreed scope

Bring selected celestial display features from the local desktop project
`../zstarview/` into `zstarview-vr`, preserving natural head movement and
controller pointing. The originally supplied path `../zstarivew/` does not exist.

The user requested:

- Gaia all-sky background.
- A locally calculated Moon phase: a white disc with a black shadow, without
  an API image or lunar surface texture.
- Sky guide display.
- Removal of search features, including existing functionality.

The user also asked whether the current desktop sky-colour model can be
reproduced. Code inspection indicates that it can; its implementation is a
proposed additional workstream, not a separately confirmed user requirement.
Keep it distinguishable from the four explicit requirements when handing off.

Network independence means no external API, live data service, or runtime
dataset download beyond loading this site's bundled assets. Full offline
installation, service workers, and offline website caching are outside scope.

Time controls, live clouds, precipitation, aircraft, satellites, meteor data,
solar observation images, NASA Moon images, arbitrary terrain/building data,
AKARI backgrounds, and new image-export features are outside scope.

## Current implementation and source references

Paths below are relative to this repository unless prefixed with `../zstarview/`.
References describe code inspected on the date above; recheck them before editing.

| Area | Current VR implementation | Desktop reference |
| --- | --- | --- |
| Rendering and astronomy | `src/main.js`; Three.js and Astronomy Engine | `../zstarview/src/zstarview/render/` |
| Gaia background | Bundled Galactic-coordinate texture with `Diffuse sky` toggle | `src/sky/gaia-background.js`; asset attribution in `public/data/` |
| Moon | White phase disc with black shadow, same update timestamp as Sun | `src/main.js` |
| Guides | Grouped under `Sky Guides`; includes poles and never-rises boundary | `src/main.js` |
| Search/target selection | Removed; named-star data remains for labels and asterisms | `src/menu/vr-menu.js` |
| Sky colour | Procedural colour interpolation in `createSkyMaterial()` | `../zstarview/src/zstarview/render/atmosphere.py`, `sky_disc.py`, `aerosol_profile.py` |

The VR application already supports asterisms, DSO extents, named-star labels,
Sun/Moon/planets, controller pointing, and a centre label ring. These are shared
dependencies to account for during search removal, not new porting work.

## Proposed implementation structure

Keep bootstrap and update orchestration in `src/main.js`. Extract the new
rendering and calculations into focused modules rather than adding large blocks
to it. Suggested module boundaries, with names left to the implementer:

- Gaia asset loading, coordinate transformation, and background material.
- Moon illumination geometry and disc rendering.
- Guide geometry and visibility management.
- If adopted: atmosphere calculation, worker messaging, and sky texture display.

Use one observation timestamp per astronomy update. Even without user time
controls, positions and phase must use the same timestamp. Keep head/controller
updates independent of expensive astronomy and atmosphere calculations.

## Phase 1: Remove search and selected-target guidance

1. Remove `Jump to Star`, its star-list page, selection state, and preview callbacks
   from `src/menu/vr-menu.js` and the integration in `src/main.js`.
2. Remove the selected-star guidance arc and selection marker; remove
   `src/menu/star-preview.js` when all imports and callers are gone.
3. Inspect desktop keyboard handling and status/help text for remaining search
   or selection paths. The remaining menu should expose display options and About.
4. Retain famous-star data needed for labels and asterism membership. In
   particular, do not delete `src/generated/famous-stars-data.js` or its generation
   script merely because the search menu used it.
5. Retain controller/head pointing labels and their target rings. They indicate
   what the user is observing and are distinct from persistent search selection.

Interpretation: remove celestial search/selection and its guidance UI. Existing
URL city lookup remains part of observation-location resolution. No new place
search UI is planned. If later instructions explicitly include city lookup in
search removal, revise the location workflow before implementation.

Completion conditions: no Jump to Star entry or selected-target guidance remains;
menu navigation, centre labels, asterism highlights, and location URLs still work.

## Phase 2: Gaia all-sky background

1. Reuse the desktop `gaia-edr3-colour-2048x1024.png` and inspect its accompanying
   manifest and README. Bundle the asset with source and attribution metadata.
2. The texture is an equirectangular map in **Galactic coordinates**. Convert sky
   directions through equatorial/Galactic coordinates; simply applying the
   existing equatorial rotation to the unconverted texture is incorrect.
3. Check longitude direction, texture origin, wrapping, and pole handling against
   identifiable Milky Way features and reference renders.
4. Render the background behind stars, DSO, asterisms, and solar-system bodies.
   Keep it distant and free of head-translation parallax.
5. Add a `Diffuse sky` display toggle. Start with a subdued brightness; transfer
   the desktop solar-altitude fade behaviour as a reference for daylight/twilight.
6. Asset failure should disable this optional layer and report its failure without
   preventing the base star scene from loading.

Colour-space conversion and intensity mapping must be explicit. Avoid applying
the desktop display mapping twice when sampling an already encoded image.

Completion conditions: Galactic alignment is correct at multiple locations and
times; no visible seam; stars remain legible; toggling affects only the intended
layer; desktop and both XR eyes show the same astronomical background.

## Phase 3: White Moon disc with black phase shadow

1. Calculate Sun/Moon/observer geometry using the existing astronomy dependency
   and the shared update timestamp. Do not fetch images.
2. Render a circular white disc with a black unilluminated region. Use the
   projected terminator of a spherical Moon; a straight cut or a translated
   circular shadow alone will not reproduce all phases.
3. Match the illuminated side to the projected Sun direction. Account for the
   observer's sky orientation and the disc's local frame rather than assuming
   that waxing always lights the same side of the screen.
4. Calculate apparent diameter from the Moon's distance. Make any readability
   enlargement an explicit rendering policy, distinct from physical angular size.
5. Integrate the disc with the current Moon gauge and centre label behaviour,
   avoiding duplicate markers. Preserve the existing below-horizon policy unless
   a separate requirement changes it.

Do not substitute textured lunar terrain or smooth Lambert grey shading for the
requested white-and-black appearance. No enlarged Moon interaction is required
by the current scope.

Completion conditions: new, crescent, quarter, gibbous, and full Moon are
recognisable; the bright side faces the Sun correctly in both hemispheres;
orientation stays correct when the user turns their head; no external requests.

## Phase 4: Sky guide visibility and missing guides

1. Group the existing horizon, ticks, cardinal labels, zenith/nadir, equator, and
   ecliptic under a `Sky Guides` display option, initially enabled.
2. Add north/south celestial-pole markers and a never-rises boundary following
   the desktop guide geometry. Avoid duplicating existing references.
3. The existing never-rises tint is currently embedded in the sky shader. Make
   it obey guide visibility or replace it with the boundary presentation so that
   disabling guides actually removes that guide information.
4. Keep guides independent of Gaia, atmosphere, asterisms, and DSO visibility.
   Use angular geometry; maintain readable labels and conservative contrast.
5. Handle equatorial and polar observer locations, where the never-rises region
   can degenerate or reach a hemisphere.

Completion conditions: one toggle hides all agreed guide components; pole
positions match latitude; boundaries work in both hemispheres and at latitude
extremes; guide changes do not hide celestial objects or Gaia.

## Proposed additional phase: Desktop atmosphere model

### Feasibility and fidelity target

The desktop implementation is a spherical-Earth scattering calculation with
Rayleigh/Mie scattering, Earth shadowing, ozone absorption, and an approximate
twilight multiple-scattering term. Its main implementation currently uses RGB
representative wavelengths. Do not infer that a spectral implementation described
in documentation is the active code path.

For the VR port, keep aerosol optical depth fixed across locations and seasons
to avoid adding a regional/seasonal dataset and its maintenance cost. Start with
the desktop reference value AOD550 = 0.15. Do not package or download the CAMS
climatology for this feature unless scope is explicitly revisited.

Target reproduction of the desktop model under matched inputs, including
coefficients, exposure, sky intensity mapping, and ambient contribution from
`sky_disc.py`. A similar blue/orange gradient is not sufficient to establish
model fidelity. Exact pixel identity across renderers is not a requirement.

### Recommended rendering strategy

1. Port the numeric model to JavaScript in a Web Worker, using batched typed-array
   calculations and chunking where necessary.
2. Produce a low-resolution all-sky texture and upload completed results to the
   main-thread renderer. Do not run the optical integration per eye per frame.
3. Use the same texture for both eyes. Head rotation samples the texture without
   triggering model recalculation.
4. Recalculate for solar position changes. AOD remains a fixed model parameter.
   The desktop's 15-second update near twilight and 60-second update outside it
   provide starting values, not measured VR performance targets.
5. Keep the last completed texture while a worker is busy. Include request
   versions so that stale results cannot overwrite a newer time state.
6. Profile texture resolution and integration counts on Quest before selecting
   production settings. Preserve sufficient angular resolution near the horizon
   and the Sun; consider nonuniform sampling or a GPU generation pass only if
   measurements justify changing the initial approach.
7. Keep ground shading and optional guide tint separate from atmospheric radiance.
   Blend Gaia with the sky deliberately so daylight does not show an unintended
   equally bright Milky Way.

### Risks to resolve

- Float precision in Earth-radius intersection calculations and low-altitude paths.
- Worker execution time and texture-upload stalls on standalone headsets.
- Linear RGB versus sRGB conversion, exposure, and renderer output transforms.
- Longitude seams and sky/ground transition artefacts.
- Dataset conversion and attribution are avoided by keeping aerosol optical
  depth constant.

Completion conditions if this phase is adopted: comparison with desktop samples
at matched inputs demonstrates the intended daylight, sunset, twilight, and night
behaviour; computation does not block head/controller updates; no external API
requests occur; worker failure leaves the scene usable with explicit status.

## Validation plan for later implementation

No tests, builds, or headset validation were performed as part of this planning
task. The following work is for the implementation handoff:

- Add focused numeric checks for Galactic transforms, phase geometry, guide
  boundaries, and atmosphere samples where adopted. Use frozen timestamps as
  internal validation inputs without adding public time controls.
- Compare reference directions and colours with the desktop source at matching
  timestamps, coordinates, and model parameters.
- Check desktop mono, desktop fisheye, and immersive XR on Quest 3; cover menu
  toggles, centre label/controller behaviour, both eyes, and entering/exiting XR.
- Measure frame-time changes and background calculation/update cost against the
  current application. Record device, refresh rate, magnitude tier, texture
  resolution, and model quality settings rather than asserting an unmeasured budget.
- Check northern/southern/equatorial/polar locations; several Moon phases;
  solar altitudes spanning daytime, sunset, twilight, and night.
- Inspect runtime requests to confirm that new features load only bundled assets.
- Run the project build after code changes; note that `npm run build` executes
  generators through `prebuild` and may update generated files.

## Documentation and delivery

When implementation is authorized and behaviour changes, update together:

- `README.md` and `README-ja_JP.md`: features, menu, and removal of Jump to Star.
- `docs/specification.md`: public display behaviour, toggles, and failure handling.
- `docs/design.md`: module boundaries, coordinates, layering, and worker lifecycle.
- `DEVELOPER_NOTES.md`: asset preparation, attribution, and maintenance workflow.

Deliver each phase as a reviewable change with its validation evidence and known
limitations. Suggested order: search removal, Gaia background, Moon phase,
guides, then the atmosphere workstream if adopted. No publishing or deployment
is part of this handoff.

# Adding a Viewing Site

## Handoff for an AI agent

This guide is intended to be usable by a person working with an AI coding
agent. The agent should adapt the commands to the actual machine and report
errors and decisions, rather than assuming the Sydney example applies. There
is no single script that completes this workflow today.

### Before starting

Tell the user what the requested workflow needs and confirm that they are
ready to proceed. For preparing a site, the prerequisites are:

- A PC with Git, Python and Node.js/npm. The tested versions and setup are
  described below; the Python environment also needs the dependencies of
  zstarview and, for Overture buildings, `overturemaps`.
- Source checkouts of both `zstarview` and `zstarview-vr`. The agent can help
  obtain and set them up; the user need not have them ready beforehand.
- Internet access for installation and for any source data not already cached,
  plus enough local storage for the downloaded data and generated files.

To publish on the user's own GitHub Pages, a GitHub account, permission to
create or update the target repository, and a way to authenticate Git and
configure Pages are also needed. GitHub CLI (`gh`) is useful but optional.
The user needs a Quest 3 and network access to the published page for the final
headset check. A published Pages site and its data may be publicly accessible;
check that this is acceptable before publication.

Ask the user to confirm the intended use and any prerequisites that cannot be
checked locally. Inspect installed tools and existing checkouts yourself rather
than requiring the user to determine their versions. If something is missing,
explain what is needed and help set it up within the authorized scope. Do not
block local preparation on GitHub or Quest prerequisites when the user has not
requested publication or headset testing.

### Establish the task

First establish the intended outcome: the site name and coordinates (or a
place to resolve), observer height or tower deck, and whether the user wants
only local files, a contribution to this project, or a site on their own
GitHub Pages. Confirm ambiguous place matches and the target GitHub account
with the user. Do not infer permission to publish from a request to prepare a
site.

Before changing anything, inspect the checkout and `git status`, preserve
unrelated changes, and check the actual Python, Node.js, npm, Git, cache and
network environment. Commands below assume Linux and two adjacent source
checkouts; adapt paths and virtual-environment commands on other systems. The
exporters import internal zstarview modules and therefore require a compatible
zstarview source checkout and its Python environment, not just a separately
installed desktop app. The documented zstarview revision is a known reference,
not a request to overwrite the user's checkout: use a separate checkout if
needed. Check each command's output and resolve missing dependencies, source
data, paths, permissions or rate limits before continuing.

Use the following checkpoints:

1. Resolve the observer and record full-precision coordinates, ground elevation,
   eye height and initial direction. The exporters' eye height is above ground;
   the registry's `elevationM` is ground elevation plus eye height.
2. Populate and inspect the actual cache. Select the water scope and building
   directories for this observer; never copy Sydney's paths without checking.
   Explain any omitted layer and verify whether missing DEM tiles are sea or
   missing land data. Downloading source data may require internet access.
3. Generate the files, register matching observer values, and build and inspect
   the site. For an individual's private copy, README rows, thumbnails and
   upstream contribution documentation are optional; they are required when
   contributing a site to this project. Do not claim visual or Quest checks
   passed unless they were actually performed.
4. For publication, inspect the intended repository, remote, branch, GitHub
   authentication and Pages configuration. Use `gh auth status` if GitHub CLI
   is available; `gh` is optional. Prepare and review the changes first, then
   publish only when requested or otherwise authorized. Never commit cache
   directories, credentials or unrelated changes. Report the deployed URL,
   deployment status, and any remaining checks to the user.

The existing workflow deploys pushes to `main` and manual workflow dispatches.
For a user's own GitHub Pages copy, the repository must contain this workflow,
Pages must use GitHub Actions as its source, and the account/repository must be
eligible to use Pages. The build assumes the repository name `zstarview-vr`
and URL prefix `/zstarview-vr/`; a different name needs a matching base-path
change. Check the actual workflow run and Pages URL after deployment. GitHub
Pages serves the viewer over HTTPS, so a Quest user does not need to configure
a local HTTPS certificate or enable developer mode for this published site.
The viewer still needs to be opened and tested on the headset by the user.

If a step cannot run on the current machine, leave a precise handoff: what was
completed, the command or action needed, the error or missing prerequisite,
and the checks still outstanding. Never invent a successful deployment or VR
test.

## Overview

This guide adds a viewing site to `zstarview-vr`, starting from fresh clones of
[zstarview](https://github.com/tos-kamiya/zstarview) (the desktop app) and
[zstarview-vr](https://github.com/tos-kamiya/zstarview-vr). The desktop app
downloads and caches the source data. Scripts in this repository turn that cache
into three small JSON files per site, which the browser loads from the
application itself.

Each site has a lowercase slug and is served at `/zstarview-vr/<slug>/`. Tokyo
Station is the default site at `/zstarview-vr/`. Every site shows the current
sky with stars through Vmag 6.0.

## What a site consists of

| Layer | File in `public/data/` | Source | Required |
| --- | --- | --- | --- |
| Terrain ridges | `terrain-ridge-<slug>.json` | Copernicus DEM GLO-90 | Yes |
| Water lines | `water-lines-<slug>.json` | OpenStreetMap inland water areas and OSM Water Polygons coastlines and sea mask; Copernicus DEM for elevations | No |
| Building roofs | `building-roofs-<slug>.json` | Overture Maps Buildings, or Project PLATEAU in Japan | No |

A site also needs an entry in `src/locations.js`, a row in both READMEs and a
thumbnail.

## 1. Set up the two repositories

The steps were tested on Linux x86_64 with Python 3.12 and Node.js 20. Use a
Node.js version supported by the installed Vite version (Vite 7 requires Node.js
20.19+ or 22.12+). GitHub CLI is optional. Clone
both repositories side by side:

```bash
mkdir zstarview-work && cd zstarview-work
git clone https://github.com/tos-kamiya/zstarview.git
git clone https://github.com/tos-kamiya/zstarview-vr.git
```

### Desktop app (data preparation)

The scripts in `zstarview-vr/scripts/` import modules from the desktop app,
including some internal ones. Use a source checkout rather than a `pipx`
installation, so that the scripts and the app share one Python environment.
The current scripts were last run against zstarview commit `60c9b523`, after
v2.0.1. If a later commit breaks an import, check out that commit.

```bash
cd zstarview
python -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -e .
# The desktop app fetches Overture Maps buildings with this CLI.
.venv/bin/pip install overturemaps
cd ..
```

The desktop app finds `overturemaps` on `PATH`. Put the environment's `bin`
directory first on `PATH` in each shell you use for these steps:

```bash
export PATH="$PWD/zstarview/.venv/bin:$PATH"
```

For a coastal site, also install the coastline data. A longitude range keeps
the download small. The downloader rounds it out to 11.25° columns:

```bash
zstarview-download-coastline --lon-min 140 --lon-max 155
```

Use `--all` to download every column. For a Japanese site with PLATEAU
coverage, prepare the municipality's buildings with its five-digit code. See
the PLATEAU section of the zstarview README:

```bash
zstarview-download-plateau-buildings prepare 13101
```

### VR app

```bash
cd zstarview-vr
npm install
npm run build   # also generates the star data
cd ..
```

Run the remaining commands from the `zstarview-vr` directory.

## 2. Make a reference capture and fill the cache

Render the view with the desktop app's image exporter. The run downloads the
data around the observer into the desktop cache, and the PNG records the exact
observer position and view. You will compare the VR scene with this image
later. Use the coordinates, a place name, or a tower name:

```bash
# Coordinates: "@<lat>;<lon>". -Z is the view azimuth, -A its altitude.
zstarview-export-image "@-33.8613593;151.2107193" -Z90 -A5 -o capture.png
# Place search:
zstarview-export-image -p "Circular Quay" -Z90 -A5 -o capture.png
# Tower name: the observer is placed on the tower's observation deck.
zstarview-export-image "taipei 101" -Zne -A-5 -o capture.png
```

Exports must start at least 60 seconds apart. Read the observer from the PNG:

```bash
python - capture.png <<'PY'
import json
import sys
from PIL import Image

with Image.open(sys.argv[1]) as image:
    metadata = json.loads(image.info["zstarview.export-image-metadata"])
print(json.dumps({"place": metadata["place"], "view": metadata["hud"]["view"]},
                 indent=2, ensure_ascii=False))
PY
```

Record these values at full precision:

- **Latitude and longitude:** `view.lat_deg` and `view.lon_deg`.
- **Heading:** `view.view_center_az_deg` and `view.view_center_alt_deg`. They
  become the desktop camera's starting direction. In XR the landscape is
  anchored to the direction the viewer faces when entering.
- **Ground elevation:** `place.resolved.ground_elevation_m`, if present.
  Captures made from coordinates or a tower name omit it. Then sample the DEM
  as shown in step 3.
- **Observation height:** the eye is 3 m above the ground, higher than the
  desktop's 1.7 m so that nearby lines do not crowd the horizon in VR. Set
  the registry `elevationM` to the ground plus 3 m. For a tower or
  platform, add its height. The desktop tower data stores it as
  `viewpoint_height_m` in
  `zstarview/src/zstarview/data/viewpoints/tower_viewpoints.json`. For
  example, Taipei 101's deck is 382 m, so the eye height is 385 m.

Print the cache directory. On Linux it is usually `~/.cache/zstarview`:

```bash
zstarview-export-image --print-cache-dir
```

The cache should now hold:

- **`copernicus-dem/`:** DEM tiles within about 138 km of the observer.
- **`water_overlay/earth_<lat>_<lon>_r<radius>_simplified.json`:** the water
  areas around the observer. Use a scope with a radius of at least 10 km. A
  scope centred nearby also works if it covers 10 km around the new observer.
- **`overture_buildings/overture_building_<lat>_<lon>_r2p5km_h0p0m/bldg/` and
  `overture_building_part_…/bldg/`:** the buildings within 2.5 km. Latitudes
  and longitudes in these names use `p` for the decimal point and `m` for a
  minus sign.

## 3. Generate the site files

Set the variables and run the three exporters. This example is Circular Quay,
Sydney:

```bash
site=sydney
lat=-33.8613593
lon=151.2107193
eye=3
cache="$HOME/.cache/zstarview"
py=python   # the zstarview environment, first on PATH
export NUMBA_CACHE_DIR="${TMPDIR:-/tmp}/zstarview-vr-numba"

"$py" scripts/generate-terrain-ridge.py "$lat" "$lon" \
  "public/data/terrain-ridge-$site.json" \
  --cache "$cache/copernicus-dem" --eye-height "$eye"

"$py" scripts/generate-water-lines.py "public/data/water-lines-$site.json" \
  --cache "$cache" --latitude "$lat" --longitude "$lon" --eye-height "$eye" \
  --inland-scope 'earth_-33.8614_+151.2107_r16.00'

"$py" scripts/generate-building-roofs.py "public/data/building-roofs-$site.json" \
  --cache "$cache" --latitude "$lat" --longitude "$lon" --eye-height "$eye" \
  --overture-dir "$cache/overture_buildings/overture_building_latm33p8614_lon151p2107_r2p5km_h0p0m/bldg" \
  --overture-dir "$cache/overture_buildings/overture_building_part_latm33p8614_lon151p2107_r2p5km_h0p0m/bldg"
```

Choose the options for the site:

| Situation | Option | Example |
| --- | --- | --- |
| City, or flat ground | Default ridge cutoff of 1,000 m. Nearby buildings in the DEM would otherwise dominate the ridge. | Sydney, Atlanta |
| Steep ground near the observer | `--min-distance-m 60` on the terrain exporter. Compare the ridge with the capture to decide. | Jungfraujoch, Manarola |
| No coastline within 10 km | `--inland-only` on the water exporter | Lake Yamanaka, Taipei 101 |
| Tower or platform | `--eye-height` with the platform height plus 3 m on all three exporters | Taipei 101 (`385`) |
| Tower parts beside the observer | `--exclude-within-m 50` on the roof exporter. The observer's own building is skipped only if its footprint contains the observer. | Taipei 101 |
| PLATEAU coverage in Japan | Omit `--overture-dir`. The exporter selects the prepared PLATEAU tiles. | Tokyo Station |

### Check the results

**Missing DEM tiles.** The terrain exporter prints `No cached tile (treated as
sea level)` for each tile it lacks. Copernicus publishes no tiles for open sea,
so those messages are harmless. A missing land tile flattens the ridge, so
fetch the tiles with the desktop app's downloader. Any key it still lists
afterwards does not exist upstream:

```bash
"$py" - "$lat" "$lon" "$cache/copernicus-dem" <<'PY'
import sys
from pathlib import Path
from zstarview.terrain.dem import fetch_copernicus_dem

lat, lon, cache = float(sys.argv[1]), float(sys.argv[2]), Path(sys.argv[3])
result = fetch_copernicus_dem(observer_lat_deg=lat, observer_lon_deg=lon,
                              max_distance_km=128.0, margin_km=10.0, cache_dir=cache)
present = {path.parent.name for path in result.paths}
print("not available:", [key.split("/")[0] for key in result.tile_keys
                         if key.split("/")[0] not in present])
PY
```

**Ground elevation.** If the capture has no ground elevation, sample the DEM
the same way the exporters do:

```bash
"$py" - "$lat" "$lon" "$cache/copernicus-dem" <<'PY'
import sys
from pathlib import Path
from zstarview.terrain.dem import (GeoTiffDem, build_download_bbox,
                                   collect_copernicus_tile_keys, sample_ground_elevation)

lat, lon, cache = float(sys.argv[1]), float(sys.argv[2]), Path(sys.argv[3])
bbox = build_download_bbox(lat_deg=lat, lon_deg=lon, radius_km=5)
dem = GeoTiffDem([cache / key for key in collect_copernicus_tile_keys(bbox)],
                 default_elevation_m=0.0)
try:
    grid = dem.build_grid(bbox)
finally:
    dem.close()
print(sample_ground_elevation(grid, latitude_deg=lat, longitude_deg=lon,
                              dem_resampling="bilinear"))
PY
```

**No water or buildings.** The water exporter stops with `Expected water
geometry in the desktop cache`, and the roof exporter with `No prepared
buildings near the observer`, when their scans find nothing. First check the
options and directories. If the site really has no water within 10 km or no
buildings within 2.5 km, leave that file out and set the layer to `null` in
step 4. Salar de Uyuni has neither.

## 4. Register the site

Add an entry to `locationRoutes` in `src/locations.js`:

```js
  sydney: {
    name: 'Circular Quay, Sydney',       // shown on the page and in the XR splash
    lat: -33.8613593,                     // must match the exported files exactly
    lon: 151.2107193,
    elevationM: 7.579180551007497,        // ground elevation + eye height
    azimuthDeg: 90,                       // desktop starting heading
    altitudeDeg: 5,
    terrain: 'terrain-ridge-sydney.json',
    water: 'water-lines-sydney.json',     // or null
    roofs: 'building-roofs-sydney.json',  // or null
    roofSource: 'Overture',               // 'PLATEAU', 'Overture' or null; selects the credit
  },
```

For a tower, also set `eyeHeightM` to the value passed as `--eye-height`. The
page rejects a site file whose latitude, longitude or eye height differs from
the entry and logs a warning in the browser console. The build copies the page
to `dist/<slug>/index.html` for each entry, so direct links and reloads work on
GitHub Pages.

## 5. Add the README row and thumbnail

Add a row to the location tables at the top of `README.md` and
`README-ja_JP.md`, with the thumbnail, the place name linked to the site URL,
and the latitude and longitude. Keep Tokyo Station first, then Matsue Station,
the main image of zstarview's README. Order the other rows as in zstarview's
`docs/gallery.md`.

Thumbnails are 240×240 JPEG images in `docs/images/thumb-<slug>.jpg`. Capture
the built page in headless Chrome and crop it. The page always shows the
current time. To capture a night sky at any hour, serve a scratch copy of
`dist/`. In that copy, the site's `index.html` hides the panel and loads a
fixed clock before the app:

```bash
rm -rf /tmp/thumb && mkdir -p /tmp/thumb && cp -r dist /tmp/thumb/zstarview-vr
cat > /tmp/thumb/zstarview-vr/fixed-clock.js <<'JS'
(() => {
  const RealDate = Date;
  const offset = RealDate.parse('2026-11-28T18:00:00Z') - RealDate.now();
  class FixedDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [RealDate.now() + offset])); }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = FixedDate;
})();
JS
sed -i 's|<head>|<head><script src="/zstarview-vr/fixed-clock.js"></script>|; s|</head>|<style>#hud{display:none!important}</style></head>|' \
  /tmp/thumb/zstarview-vr/sydney/index.html
(cd /tmp/thumb && python3 -m http.server 4181) &
google-chrome --headless=new --use-gl=angle --use-angle=swiftshader \
  --enable-unsafe-swiftshader --hide-scrollbars --window-size=1920,1080 \
  --virtual-time-budget=20000 --screenshot=/tmp/thumb/raw.png \
  http://localhost:4181/zstarview-vr/sydney/
kill %1
python -c "from PIL import Image; Image.open('/tmp/thumb/raw.png').convert('RGB').crop((540, 120, 1380, 960)).resize((240, 240), Image.LANCZOS).save('docs/images/thumb-sydney.jpg', quality=85, optimize=True)"
```

Set the timestamp to a night time at the site. Take the screenshot from the
site's own path, because the app chooses the site from the URL. Move the crop
box to frame the site's main feature. "Location thumbnails" in
[Developer Notes](../DEVELOPER_NOTES.md) lists the crops used so far.

## 6. Build and check

```bash
npm run build
git diff --check
test -f dist/sydney/index.html && echo ok
npm run preview
```

Open `http://localhost:4173/zstarview-vr/` and the new site URL, then reload
both. Check:

- The panel names the new site, and the data credits match the layers it has.
- The Network panel shows one request for each of the site's files, with no
  console warnings about mismatched observers.
- The starting view matches the capture's heading. The ridges, water lines and
  roofs match the capture.
- Looking around the full 360° shows no gaps at north or stray shapes beside the
  viewer.

On a headset, enter and exit XR, look around, and move your head sideways. Near
water and roofs should shift against distant ridges, and the frame rate should
stay steady.

## 7. Record sources and publish

Add a paragraph for the site under "Viewing Sites" in `DEVELOPER_NOTES.md`. It
should list the capture, elevation, ridge cutoff, water scope, roof source and
any intentional difference from the desktop view. Keep the credits for new
data sources there and in the page. OpenStreetMap and Overture Maps data are
under the Open Database License. Update `docs/specification.md` where it lists
the site paths and starting headings.

The repository publishes to GitHub Pages from `main` through
`.github/workflows/deploy-pages.yml`. To contribute a site, open a pull request
against `tos-kamiya/zstarview-vr`. To publish your own copy, keep the
repository name `zstarview-vr`, because the build uses `/zstarview-vr/` as its
base path. Then set Settings → Pages → Source to GitHub Actions and push to
`main`.

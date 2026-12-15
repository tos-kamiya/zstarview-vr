# zstarview-vr Release Notes

Entries before 0.10.26 were reconstructed from the Git history. Dates are
the dates of the version bump commits.

## 0.10.34 - 2026-12-15

- Clarify that the VR time-lapse trigger is the controller grip button (middle
  finger) in the VR entry splash message, the 2D HUD hint, and the READMEs.

## 0.10.33 - 2026-12-15

- Add a 500x forward time-lapse preview with 3D star and solar-system trails,
  triggered by holding a controller grip button in VR or holding `F` on desktop
  and returning immediately to live time on release.
- Add adaptive coarse atmosphere updates with automatic procedural sky fallback
  and a time-lapse HUD in both VR and desktop modes.

## 0.10.32 - 2026-12-13

- Switch the bundled Gaia diffuse sky background from EDR3 to Gaia DR4 and
  raise its brightness multiplier from 0.5 to 1.0 to match the dimmer DR4 map.

## 0.10.31 - 2026-11-29

- Show stars through magnitude 7.0 at all viewing locations.
- Remove the Tokyo magnitude 7.0 trial URL.

## 0.10.30 - 2026-11-29

- Add a Tokyo Station view for testing stars through magnitude 7.0.

## 0.10.29 - 2026-11-29

- Update the star catalog to match zstarview's Hipparcos new reduction data,
  while retaining the 6.0 magnitude display limit.

## 0.10.28 - 2026-11-29

- Show distant sea-surface arcs in the Maunakea view.

## 0.10.27 - 2026-11-29

- Draw sampled surface lines on rivers and lakes, in addition to their
  shorelines and the existing sea arcs.
- Add viewing locations at Tokyo Tower, Izumo, Bliss Hill, Marina Bay,
  Burj Khalifa, Westminster Bridge, and Maunakea.

## 0.10.26 - 2026-11-29

- Match the desktop sky brightness. The sky colour is scaled by 0.3, the
  zstarview default sky opacity, and keeps the desktop's weak luminance
  blend (about 0.03). It was previously scaled by 0.16 with a 0.18 blend.
  The sky is brighter and more saturated, and its colours now match
  zstarview.

## 0.10.25 - 2026-11-29

- Adopt the zstarview sky colour calibration: a greener solar radiance,
  weaker twilight multiple scattering, and a less blue night ambient floor.
  The daytime and twilight sky is less blue than before.

## 0.10.24 - 2026-11-29

- Raise the VR eye height from 1.7 m to 3.0 m above the ground, so nearby
  terrain, water and roof lines no longer crowd the horizon. The Taipei 101
  Observatory now observes from 385 m.
- Regenerate the terrain, water and roof data for every site at the new
  heights.

## 0.10.23 - 2026-11-29

- Keep the desktop view's heading when entering VR, instead of turning every
  site to face north. A headset recenter applies the same alignment again.

## 0.10.22 - 2026-11-29

- Draw each distance-band terrain ridge at a constant depth, the middle of
  its band, so near ridges no longer zigzag in depth in stereo.
- Stop drawing the global main ridge.

## 0.10.21 - 2026-11-29

- Update build dependencies (Vite 7.3.8, three 0.183.2) to resolve open
  security alerts.

## 0.10.20 - 2026-11-29

- Brighten the Earth guide coastlines (peak opacity 0.2 to 0.6).

## 0.10.19 - 2026-11-29

- Draw the Earth guide's night-side coastlines as 1 px screen-space lines,
  so they no longer widen near the horizon.

## 0.10.18 - 2026-11-28

- Add the Matsue Station viewpoint (`/matsue/`).

## 0.10.17 - 2026-11-28

- Show the viewing site and usage hint in American English only.

## 0.10.16 - 2026-11-28

- Add the Salar de Uyuni viewpoint (`/uyuni/`).
- Water and roof layers are optional for each site and are skipped,
  together with their credits, when a site has no such data.

## 0.10.15 - 2026-11-28

- Add the Atlanta viewpoint (`/atlanta/`).

## 0.10.14 - 2026-11-28

- Add the Manarola viewpoint (`/manarola/`).

## 0.10.13 - 2026-11-28

- Add the Taipei 101 Observatory viewpoint (`/taipei101/`).
- Support a separate eye height for each site.

## 0.10.12 - 2026-11-28

- Add the Sagrada Família, Barcelona viewpoint (`/sagradafamilia/`).
- Make the direction labels smaller.

## 0.10.11 - 2026-11-28

- Add the Lake Yamanaka (Mt. Fuji view) viewpoint (`/mtfuji/`).

## 0.10.10 - 2026-11-28

- Add the Circular Quay, Sydney viewpoint (`/sydney/`).

## 0.10.9 - 2026-11-28

- Add the Jungfraujoch viewpoint (`/jungfraujoch/`). The root URL keeps the
  default viewpoint near Tokyo Station.

## 0.10.8 - 2026-11-28

- Show nearby building roofs around Tokyo from PLATEAU data.

## 0.10.7 - 2026-11-28

- Show coastlines, inland water and sea lines around Tokyo from
  OpenStreetMap data.

## 0.10.6 - 2026-11-28

- Place terrain ridges at scene depths derived from their real distances, so
  near and far ridges show different parallax in VR.

## 0.10.5 - 2026-11-28

- Draw terrain ridges as wider lines so they are easier to see.

## 0.10.4 - 2026-11-28

- Add secondary terrain ridges for each distance band.

## 0.10.3 - 2026-11-28

- Show the terrain skyline around Tokyo from Copernicus DEM GLO-90.

## 0.10.2 - 2026-11-28

- Add the Earth guide below the horizon, with land, coastlines and city
  lights.

## 0.10.1 - 2026-11-28

- Add the Gaia all-sky background, Moon phases, and sky guides such as
  celestial-pole markers and the never-rises boundary.
- Colour the sky with the zstarview RGB atmosphere model, computed in a Web
  Worker.
- Make the viewer viewing-only: it opens over Tokyo with stars through
  magnitude 6, and is explored with the arrow keys on desktop and by looking
  around in VR. The VR menu, the city and magnitude URL parameters, and the
  fainter star layers were removed. Old URLs still open the same view.

## 0.10.0 - 2026-03-11

- Add the VR center label panel, including named stars, that follows the
  pointer.
- Adjust the solar-system markers for VR labels.

## 0.9.0 - 2026-03-08

- Add display toggles to the VR menu.

## 0.8.3 - 2026-03-08

- Refactor the VR menu, asterism and star preview rendering.

## 0.8.2 - 2026-03-08

- Tune the asterism lines and refine the VR menu interaction.

## 0.8.1 - 2026-03-07

- Sync the asterism data with zstarview and adjust asterism hover rendering
  and selection.

## 0.8.0 - 2026-03-06

- Port the asterism overlays from zstarview and stabilize the VR labels.

## 0.7.0 - 2026-03-01

- Add a VR star selection menu with a great-circle guide to the selected
  star.
- Tune star and planet marker sizes and faint-star opacity.

## 0.6.1 - 2026-03-01

- Load the star catalogs for magnitudes 6 to 10 from binary data.
- Show lazy-load progress and preloaded star data in the VR splash.

## 0.6.0 - 2026-03-01

- Sync the star catalog with zstarview and add a magnitude 10 layer, mainly
  for benchmarking.
- Increase the VR star density.

## 0.5.0 - 2026-03-01

- Draw planets as magnitude-based discs with a bloom effect.

## 0.4.2 - 2026-03-01

- Add lazily loaded star layers for magnitudes 7 to 9.
- Use ten star size and opacity levels.

## 0.4.1 - 2026-02-28

- Fix the star right-ascension orientation.
- Add Uranus, Neptune and Pluto markers.

## 0.4.0 - 2026-02-28

- Add a desktop fisheye view (`view=fisheye180`) with arrow-key controls.
- Show the app version in the VR splash.

## 0.3.1 - 2026-02-28

- Render the ground as a lower-hemisphere mask.

## 0.3.0 - 2026-02-28

- Add star labels for the controller pointer.
- Rotate the star field for the observer's location and time.
- Disable XR foveation to keep star sizes stable.

## 0.2.0 - 2026-02-28

- Add the 3D star field, Sun, Moon and planet markers, ecliptic and
  celestial-equator guides, and a sky colour overlay.
- Choose the location from the URL (`lat`/`lon` or `city`) and show it in a
  VR startup splash.

## 0.1.0 - 2026-02-28

- First version.

# zstarview-vr

Experimental WebXR port of the AI-assisted Python sky viewer “zstarview”.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/screenshot-tokyotower-timelapse.jpg" alt="Time-lapse star trails looking up at Tokyo Tower" width="100%"><br><sub>Time-lapse preview looking up at Tokyo Tower</sub></td>
    <td align="center" width="33%"><img src="docs/images/screenshot-tokyo-evening.jpg" alt="Evening sky between buildings at Tokyo Station" width="100%"><br><sub>Evening sky between buildings at Tokyo Station</sub></td>
    <td align="center" width="33%"><img src="docs/images/screenshot-mtfuji-twilight.jpg" alt="Twilight view of Mt. Fuji, Milky Way, and Earth guide from Lake Yamanaka" width="100%"><br><sub>Mt. Fuji, Milky Way, and Earth guide at Lake Yamanaka</sub></td>
  </tr>
</table>

## Viewing locations

<table>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/sydney/"><img src="docs/images/thumb-sydney.jpg" alt="View from Circular Quay, Sydney" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/sydney/">Circular Quay, Sydney, Australia</a><br>33.8613593° S, 151.2107193° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/"><img src="docs/images/thumb-tokyo.jpg" alt="View from Tokyo Station" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/">Tokyo Station, Japan (default)</a><br>35.681236° N, 139.767125° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/tokyotower/"><img src="docs/images/thumb-tokyotower.jpg" alt="View near Tokyo Tower" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/tokyotower/">Near Tokyo Tower, Japan</a><br>35.65691967° N, 139.74599241° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/"><img src="docs/images/thumb-mtfuji.jpg" alt="View toward Mt. Fuji from Lake Yamanaka" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/">Lake Yamanaka (Mt. Fuji view), Japan</a><br>35.41968° N, 138.90013° E</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/matsue/"><img src="docs/images/thumb-matsue.jpg" alt="View from Matsue Station" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/matsue/">Matsue Station, Japan</a><br>35.4641778° N, 133.0628539° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/izumo/"><img src="docs/images/thumb-izumo.jpg" alt="View from Izumotaisha-mae Station" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/izumo/">Izumotaisha-mae Station, Japan</a><br>35.393227° N, 132.687136° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/"><img src="docs/images/thumb-taipei101.jpg" alt="View from the Taipei 101 observatory" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/">Taipei 101 Observatory, Taiwan</a><br>25.033964° N, 121.564468° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/marinabay/"><img src="docs/images/thumb-marinabay.jpg" alt="Marina Bay, Singapore" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/marinabay/">Marina Bay, Singapore</a><br>1.28815° N, 103.85905° E</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/burjkhalifa/"><img src="docs/images/thumb-burjkhalifa.jpg" alt="Near Burj Khalifa, Dubai, United Arab Emirates" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/burjkhalifa/">Near Burj Khalifa, Dubai, United Arab Emirates</a><br>25.1957° N, 55.27518° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/manarola/"><img src="docs/images/thumb-manarola.jpg" alt="View from Manarola" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/manarola/">Manarola, Italy</a><br>44.10761° N, 9.72548° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/"><img src="docs/images/thumb-jungfraujoch.jpg" alt="View from Jungfraujoch" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/">Jungfraujoch, Switzerland</a><br>46.5475788° N, 7.9789741° E</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/"><img src="docs/images/thumb-sagradafamilia.jpg" alt="View from the Sagrada Família" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/">Sagrada Família, Barcelona, Spain</a><br>41.40410° N, 2.17384° E</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/westminster/"><img src="docs/images/thumb-westminster.jpg" alt="Westminster Bridge, London, United Kingdom" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/westminster/">Westminster Bridge, London, United Kingdom</a><br>51.5008257° N, 0.1209896° W</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/uyuni/"><img src="docs/images/thumb-uyuni.jpg" alt="View from Salar de Uyuni" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/uyuni/">Salar de Uyuni, Bolivia</a><br>20.2042644° S, 67.5149954° W</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/atlanta/"><img src="docs/images/thumb-atlanta.jpg" alt="View from Atlanta" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/atlanta/">Atlanta, Georgia, United States</a><br>33.660109° N, 84.4102046° W</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/bliss/"><img src="docs/images/thumb-bliss.jpg" alt="View from Bliss Hill" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/bliss/">Bliss Hill, California, United States</a><br>38.24858° N, 122.41077° W</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/maunakea/"><img src="docs/images/thumb-maunakea.jpg" alt="Maunakea, Hawaii, United States" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/maunakea/">Maunakea, Hawaii, United States</a><br>19.8207° N, 155.4681° W</sub></td>
    <td></td>
    <td></td>
    <td></td>
  </tr>
</table>

This repository represents a milestone snapshot of an ongoing migration
from a desktop Python/Qt application to a browser-based immersive prototype.

Original desktop application:  
https://github.com/tos-kamiya/zstarview (Python/Qt version)

## Usage (VR Mode)

Open a location above in the Quest Browser, select **Enter VR**, and look around. The viewer shows the current sky from the selected location with stars through Vmag 7.0. Hold either controller's **grip button (middle finger)** to run a 500x forward time-lapse preview with 3D star and solar-system trails; release the grip to return immediately to live time.

The eye height is 3.0 m above the ground (385 m at the Taipei 101 Observatory, the 382 m deck plus 3.0 m). The desktop zstarview uses 1.7 m; the higher viewpoint keeps nearby terrain, water and roof lines from crowding the horizon in VR.

## Feature: VR Center Label Ring Panel

In VR, `zstarview-vr` now includes a center label ring panel that reduces label clutter near the current target area.

- When the Sun, Moon, planets, or named stars enter the center target zone, their labels move from the sky into a transparent donut-shaped HUD panel.
- If only one object is active, its ring label stays at the top of the panel to reduce motion.
- If multiple objects are active, labels are placed around the ring from their relative directions within the current group.
- While a controller trigger is held, the center target zone and the ring panel follow the controller pointing direction.
- The sky target itself is reinforced with target rings, while the panel remains intentionally very faint.

Related marker behavior:

- The Sun uses a crosshair-style gauge marker; the Moon uses its phase disc.
- Planets use their existing marker plus a crosshair-style gauge marker.
- Solar-system labels are no longer shown as always-on world labels; they are shown through the center panel when relevant.

The Gaia DR4 texture is an equirectangular Galactic-coordinate map and is bundled locally. It fades in daylight and is rendered behind stars and celestial objects. If the image cannot load, the star scene remains available and the status reports the missing layer.

The sky colour uses the desktop project's RGB spherical-atmosphere model. It is recomputed in a Web Worker from the Sun's altitude and azimuth, with a fixed AOD550 of 0.15, and shared by desktop and both XR eyes. The display is dimmed to preserve star visibility, and the Gaia background is blended softly over it. The initial 128×64 texture is a profiling setting; Quest performance and desktop colour matching still need device validation. If generation fails, the procedural sky remains available.

`Sky Guides` also includes north and south celestial-pole markers. The never-rises boundary follows the observer's hemisphere and latitude; at the equator it collapses to a pole and is omitted.
Named-star search and persistent selected-target guidance have been removed; named-star labels and asterism pointing highlights remain.

Look below the horizon to see the far side of Earth. Daylit land and oceans are tinted, and coastlines and city lights appear on the night side. The guide updates with the Sun and is visible in desktop and VR views.

Thin lines near the horizon show the terrain ridges of each distance band around the observer, each at the depth of its band. The bundled 360° profiles are derived from Copernicus DEM GLO-90.

Blue lines show local coastlines and inland water boundaries, with arcs across sea and inland water surfaces. The water lines use the same 3D distance scale as the ridges. The source data includes OpenStreetMap inland water polygons and [OSM Water Polygons](https://osmdata.openstreetmap.de/data/water-polygons.html) for coastlines and the sea mask; it is © OpenStreetMap contributors and available under the [ODbL](https://www.openstreetmap.org/copyright). Water elevations are estimated using Copernicus DEM GLO-90.

Pale roof polygons show nearby buildings at locations where building data is available. Depending on the location, the geometry is derived from [Project PLATEAU](https://www.mlit.go.jp/plateau/) or [Overture Maps Buildings](https://docs.overturemaps.org/guides/buildings/), and uses the same 3D distance scale as the terrain. Overture's building data includes © OpenStreetMap contributors and is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/); see [Overture's attribution and licensing](https://docs.overturemaps.org/attribution/) for its data sources.

## Feature: Asterism Overlay (Imported from zstarview)

- Asterisms are always shown as dim ambient lines, and pointing at a famous star brightens the matching pattern.
- If multiple asterisms share the same star, the overlay rotates every 3 seconds.
- Asterism definitions are imported in HIP/source-id form to match zstarview data.

Imported asterisms:

- Winter: `Winter Triangle`, `Orion's Belt`, `Winter Hexagon`, `Southern Cross`, `Southern Pointers`, `Diamond Cross`, `False Cross`
- Spring: `Big Dipper`, `Little Dipper`, `Spring Triangle`, `Arc to Arcturus`, `Leo Sickle`, `Southern Triangle`
- Summer: `Summer Triangle`, `Northern Cross`, `Teapot`, `Keystone`
- Autumn: `Great Square of Pegasus`, `Circlet of Pisces`, `Water Jar of Aquarius`, `Cassiopeia W`, `House of Cepheus`, `Job's Coffin`

## Usage (Desktop Mode)

Open the same URL and use the arrow keys to look around. Left and right change azimuth. Up and down change altitude. Hold **`F`** (without modifier keys) to preview a 500x forward time-lapse with 3D star and solar-system trails; release **`F`** to return immediately to live time.

## License

This project's code is licensed under the MIT License.

- [LICENSE](./LICENSE)

Data source licenses:

- Water and coastlines: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), including [OSM Water Polygons](https://osmdata.openstreetmap.de/data/water-polygons.html), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- Buildings: [Overture Maps Buildings](https://docs.overturemaps.org/attribution/) (including © OpenStreetMap contributors) under the Open Database License, or processed [Project PLATEAU](https://www.mlit.go.jp/plateau/site-policy/) 3D city models, depending on the site.
- Terrain: modified [Copernicus DEM GLO-90](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) data.

- Earth guide land and coastlines use public-domain [Natural Earth land polygons](https://www.naturalearthdata.com/about/terms-of-use/). Night lights use processed 2025 VIIRS data produced by the [Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines](https://eogdata.mines.edu/products/vnl/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [Earth guide assets](./DEVELOPER_NOTES.md#earth-guide-assets) for the processing details.

- Star catalog (source for generated star data): Hipparcos new reduction (van Leeuwen 2007) and Tycho-2 Catalogue (Hog et al. 2000), via CDS Strasbourg
  Source (Hipparcos new reduction): https://cdsarc.cds.unistra.fr/ftp/I/311/
  Source (Tycho-2): https://cdsarc.cds.unistra.fr/ftp/I/259/  
  License note in zstarview: ODbL or CC BY-NC 3.0 IGO (non-commercial)
- Deep-sky objects (`public/data/dso.csv`): OpenNGC via PyOngc  
  Source: https://github.com/mattiaverga/OpenNGC  
  License: CC BY-SA 4.0
- Diffuse sky background (`public/data/gaia-dr4-colour-2048x1024.png`): [ESA Gaia DR4 colour map](https://www.esa.int/media/about-us/directorates/science/gaia/the-milky-way-in-full-colour-from-gaia-s-data-release-4) (ESA/Gaia/DPAC; acknowledgements: Sandro Moreira, Andre Moitinho (Faculty of Sciences of the University of Lisbon), Gaia Archive Visualisation Service (GAVS)), under [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) or ESA Standard Licence.

## Developer Notes

For build/development/setup details, see:

- [DEVELOPER_NOTES.md](./DEVELOPER_NOTES.md)
- [Adding a Viewing Site](./docs/adding-a-viewing-site.md): a guide for AI coding agents helping prepare and publish a location with zstarview
- [Release Notes](./release-notes.md)

## Acknowledgements

Thanks to Gemini, Codex, and Claude for their assistance in developing this project.

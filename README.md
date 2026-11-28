# zstarview-vr

Experimental WebXR port of the AI-assisted Python sky viewer “zstarview”.

## Viewing locations

| View | Location | Description |
| --- | --- | --- |
| <a href="https://tos-kamiya.github.io/zstarview-vr/"><img src="docs/images/thumb-tokyo.jpg" alt="View from Tokyo Station" width="120" height="120"></a> | [Tokyo Station, Japan (default)](https://tos-kamiya.github.io/zstarview-vr/) | Viewpoint near Tokyo Station (35.681236° N, 139.767125° E). The URL needs no site name. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/"><img src="docs/images/thumb-jungfraujoch.jpg" alt="View from Jungfraujoch" width="120" height="120"></a> | [Jungfraujoch, Switzerland](https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/) | Desktop gallery viewpoint (46.5475788° N, 7.9789741° E), with Alpine ridges, inland water lines from OpenStreetMap, and nearby roofs from Overture Maps. The desktop camera starts facing east, 5° above the horizon. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/sydney/"><img src="docs/images/thumb-sydney.jpg" alt="View from Circular Quay, Sydney" width="120" height="120"></a> | [Circular Quay, Sydney, Australia](https://tos-kamiya.github.io/zstarview-vr/sydney/) | Desktop gallery viewpoint (33.8613593° S, 151.2107193° E), with Sydney Harbour coastlines and inland water lines from OpenStreetMap, and nearby roofs from Overture Maps. The desktop camera starts facing east, 5° above the horizon. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/"><img src="docs/images/thumb-mtfuji.jpg" alt="View toward Mt. Fuji from Lake Yamanaka" width="120" height="120"></a> | [Lake Yamanaka (Mt. Fuji view), Japan](https://tos-kamiya.github.io/zstarview-vr/mtfuji/) | Desktop gallery viewpoint on the eastern shore of Lake Yamanaka (35.41968° N, 138.90013° E), with Mt. Fuji on the main ridge, inland water lines from OpenStreetMap, and nearby roofs from Overture Maps. The desktop camera starts facing southwest, 5° above the horizon. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/"><img src="docs/images/thumb-sagradafamilia.jpg" alt="View from the Sagrada Família" width="120" height="120"></a> | [Sagrada Família, Barcelona, Spain](https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/) | Desktop gallery viewpoint beside the Sagrada Família (41.40410° N, 2.17384° E), with the Mediterranean horizon, coastlines and inland water lines from OpenStreetMap, and nearby roofs from Overture Maps. The desktop camera starts facing southeast, 5° above the horizon. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/"><img src="docs/images/thumb-taipei101.jpg" alt="View from the Taipei 101 observatory" width="120" height="120"></a> | [Taipei 101 Observatory, Taiwan](https://tos-kamiya.github.io/zstarview-vr/taipei101/) | Desktop gallery viewpoint from the Taipei 101 observation deck (25.033964° N, 121.564468° E), 382 m above the ground. Shows the Taipei Basin ridges, inland water lines from OpenStreetMap, and city roofs from Overture Maps below eye level. The desktop camera starts facing northeast, 5° below the horizon. |
| <a href="https://tos-kamiya.github.io/zstarview-vr/manarola/"><img src="docs/images/thumb-manarola.jpg" alt="View from Manarola" width="120" height="120"></a> | [Manarola, Italy](https://tos-kamiya.github.io/zstarview-vr/manarola/) | Desktop gallery viewpoint in the Cinque Terre village (44.10761° N, 9.72548° E), with the steep hillsides above the village, the Ligurian Sea horizon, coastlines from OpenStreetMap, and village roofs from Overture Maps. The desktop camera starts facing southeast, 5° above the horizon. |

This repository represents a milestone snapshot of an ongoing migration
from a desktop Python/Qt application to a browser-based immersive prototype.

Original desktop application:  
https://github.com/tos-kamiya/zstarview (Python/Qt version)

## Usage (VR Mode)

Open a location above in the Quest Browser, select **Enter VR**, and look around. The viewer shows the current sky from the selected location with stars through Vmag 6.0.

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

The Gaia texture is an equirectangular Galactic-coordinate map and is bundled locally. It fades in daylight and is rendered behind stars and celestial objects. If the image cannot load, the star scene remains available and the status reports the missing layer.

The sky colour uses the desktop project's RGB spherical-atmosphere model. It is recomputed in a Web Worker from the Sun's altitude and azimuth, with a fixed AOD550 of 0.15, and shared by desktop and both XR eyes. The display is dimmed to preserve star visibility, and the Gaia background is blended softly over it. The initial 128×64 texture is a profiling setting; Quest performance and desktop colour matching still need device validation. If generation fails, the procedural sky remains available.

`Sky Guides` also includes north and south celestial-pole markers. The never-rises boundary follows the observer's hemisphere and latitude; at the equator it collapses to a pole and is omitted.
Named-star search and persistent selected-target guidance have been removed; named-star labels and asterism pointing highlights remain.

Look below the horizon to see the far side of Earth. Daylit land and oceans are tinted, and coastlines and city lights appear on the night side. The guide updates with the Sun and is visible in desktop and VR views.

Thin lines near the horizon show the main terrain skyline and ridges at different distances around Tokyo. The bundled 360° profiles are derived from Copernicus DEM GLO-90.

Blue lines show local coastlines and inland water boundaries, with arcs across the sea surface. The water lines use the same 3D distance scale as the ridges. Water data is © OpenStreetMap contributors and is available under the [ODbL](https://www.openstreetmap.org/copyright).

Pale roof polygons show nearby buildings around the Tokyo observer. The roof geometry is derived from [Project PLATEAU](https://www.mlit.go.jp/plateau/) data and uses the same 3D distance scale as the terrain.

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

Open the same URL and use the arrow keys to look around. Left and right change azimuth. Up and down change altitude.

## License

This project is licensed under the MIT License.

- [LICENSE](./LICENSE)

Data source licenses (inherited from zstarview dataset sources):

- Earth guide land and coastlines use public-domain [Natural Earth land polygons](https://www.naturalearthdata.com/about/terms-of-use/). For the VIIRS city lights credit, conversion and license, see the [Earth guide assets](./DEVELOPER_NOTES.md#earth-guide-assets).

- Star catalog (source for generated star data): Hipparcos and Tycho Catalogues (ESA 1997), plus Tycho-2 Catalogue (Hog et al. 2000), via CDS Strasbourg  
  Source (Hipparcos/Tycho): https://cdsarc.cds.unistra.fr/ftp/I/239/  
  Source (Tycho-2): https://cdsarc.cds.unistra.fr/ftp/I/259/  
  License note in zstarview: ODbL or CC BY-NC 3.0 IGO (non-commercial)
- Deep-sky objects (`public/data/dso.csv`): OpenNGC via PyOngc  
  Source: https://github.com/mattiaverga/OpenNGC  
  License: CC BY-SA 4.0

## Developer Notes

For build/development/setup details, see:

- [DEVELOPER_NOTES.md](./DEVELOPER_NOTES.md)

## Acknowledgements

This project was developed with assistance from Google Gemini 3 and OpenAI GPT-5 (Codex).

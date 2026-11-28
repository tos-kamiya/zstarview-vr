"""Export the desktop Earth guide's coastlines as compact lon/lat polylines.

The rings are split at artificial edges (the antimeridian and the south-pole
closure) so that only real coastlines remain. Runtime code densifies each
polyline along great circles before projecting it into the sky.
"""

import argparse
import json
from pathlib import Path


def is_artificial_edge(start, end):
    return (
        all(abs(abs(lon) - 180) < 1e-6 for lon, _ in (start, end))
        or all(lat <= -90 + 1e-6 for _, lat in (start, end))
    )


def ring_polylines(points):
    count = len(points)
    cuts = [
        index
        for index in range(count)
        if is_artificial_edge(points[index], points[(index + 1) % count])
    ]
    if not cuts:
        return [points + points[:1]]
    polylines = []
    for cut_index, cut in enumerate(cuts):
        end = cuts[(cut_index + 1) % len(cuts)]
        # Walk from the vertex after one artificial edge to the start of the next.
        line = []
        index = (cut + 1) % count
        while True:
            line.append(points[index])
            if index == end:
                break
            index = (index + 1) % count
        if len(line) >= 2:
            polylines.append(line)
    return polylines


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rings", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rings = json.loads(args.rings.read_text(encoding="utf-8"))["rings"]

    polylines = []
    for ring in rings:
        for line in ring_polylines(ring["points_lonlat_deg"]):
            flat = []
            for lon, lat in line:
                flat.extend((round(lon, 4), round(lat, 4)))
            polylines.append(flat)

    output = {
        "format": "earth-guide-coastlines-v1",
        "source": "Natural Earth 1:110m land polygons, desktop zstarview LOD 3",
        "coordinates": "flattened [lon, lat, ...] in degrees",
        "polylines": polylines,
    }
    args.output.write_text(
        json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()

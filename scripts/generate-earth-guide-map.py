"""Rasterize the desktop Earth guide's land rings with Pillow."""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


def is_artificial_edge(start, end):
    return (
        all(abs(abs(lon) - 180) < 1e-6 for lon, _ in (start, end))
        or all(lat <= -90 + 1e-6 for _, lat in (start, end))
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rings", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rings = json.loads(args.rings.read_text(encoding="utf-8"))["rings"]

    # Match the desktop land-mask sampling grid at 2x supersampling.
    size = (2880, 1440)
    land = Image.new("L", size)
    coast = Image.new("L", size)
    land_draw = ImageDraw.Draw(land)
    coast_draw = ImageDraw.Draw(coast)
    for ring in rings:
        points = ring["points_lonlat_deg"]
        pixels = [((lon + 180) * 8, (90 - lat) * 8) for lon, lat in points]
        land_draw.polygon(pixels, fill=255)
        for index, start in enumerate(points):
            next_index = (index + 1) % len(points)
            if not is_artificial_edge(start, points[next_index]):
                coast_draw.line((pixels[index], pixels[next_index]), fill=255, width=3)

    output_size = (1440, 720)
    red = land.resize(output_size, Image.Resampling.BOX)
    green = coast.resize(output_size, Image.Resampling.BOX)
    Image.merge("RGB", (red, green, Image.new("L", output_size))).save(
        args.output, optimize=True
    )


if __name__ == "__main__":
    main()

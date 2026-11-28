"""Rasterize the desktop Earth guide's land rings with Pillow.

Coastlines are exported separately by generate-earth-guide-coastlines.py.
"""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rings", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rings = json.loads(args.rings.read_text(encoding="utf-8"))["rings"]

    # Match the desktop land-mask sampling grid at 2x supersampling.
    size = (2880, 1440)
    land = Image.new("L", size)
    land_draw = ImageDraw.Draw(land)
    for ring in rings:
        points = ring["points_lonlat_deg"]
        pixels = [((lon + 180) * 8, (90 - lat) * 8) for lon, lat in points]
        land_draw.polygon(pixels, fill=255)

    output_size = (1440, 720)
    land.resize(output_size, Image.Resampling.BOX).save(args.output, optimize=True)


if __name__ == "__main__":
    main()

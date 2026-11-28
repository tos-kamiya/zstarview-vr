"""Export coastal and inland water lines from the desktop zstarview cache."""

import argparse
import json
from pathlib import Path

from zstarview.coastline_tiles import load_coastline_overlay_polylines
from zstarview.gui.water_overlay_cache import load_water_overlay_cache
from zstarview.terrain.dem import (
    GeoTiffDem,
    build_download_bbox,
    collect_copernicus_tile_keys,
    sample_ground_elevation,
)
from zstarview.water_mask_interface import sample_water_surface_interface_points
from zstarview.water_overlay import (
    DEFAULT_WATER_BOUNDARY_RADIUS_KM,
    build_water_overlay_polylines,
)
from zstarview.water_surface_rings import build_water_surface_ring_polylines

LATITUDE = 35.681236
LONGITUDE = 139.767125
EYE_HEIGHT_M = 1.7


def serialize_lines(lines):
    return [
        [
            [round(point.alt_deg, 5), round(point.az_deg % 360, 5),
             round(point.distance_km * 1000, 2)]
            for point in line.points
        ]
        for line in lines
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, required=True)
    args = parser.parse_args()
    snapshot = load_water_overlay_cache(
        "earth_+35.6569_+139.7460_r16.00", cache_root=args.cache / "water_overlay"
    )
    if snapshot is None:
        parser.error("The Tokyo-area inland-water snapshot is missing")

    radius_km = DEFAULT_WATER_BOUNDARY_RADIUS_KM
    bbox = build_download_bbox(
        lat_deg=LATITUDE, lon_deg=LONGITUDE, radius_km=radius_km + 10.0
    )
    tiles = [args.cache / "copernicus-dem" / key for key in collect_copernicus_tile_keys(bbox)]
    dem = GeoTiffDem(tiles, default_elevation_m=0.0)
    try:
        grid = dem.build_grid(bbox)
    finally:
        dem.close()

    def ground_elevation(latitude, longitude):
        return sample_ground_elevation(
            grid, latitude_deg=latitude, longitude_deg=longitude, dem_resampling="bilinear"
        )

    ground_m = ground_elevation(LATITUDE, LONGITUDE)
    view = {
        "observer_lat_deg": LATITUDE,
        "observer_lon_deg": LONGITUDE,
        "observer_height_m": ground_m + EYE_HEIGHT_M,
        "max_distance_km": radius_km,
    }
    coastlines = load_coastline_overlay_polylines(**view)
    inland = build_water_overlay_polylines(
        snapshot.footprints,
        **view,
        fallback_surface_height_m=ground_m,
        target_ground_elevation_m_sampler=ground_elevation,
    )
    inland = [line for line in inland if line.water_category != "coastline"]
    sea_points = sample_water_surface_interface_points(**view)
    rings = build_water_surface_ring_polylines(sea_points)
    if not coastlines or not inland or not rings:
        parser.error("Expected coastline, inland-water and sea-surface data in the desktop cache")

    data = {
        "observer": {"lat": LATITUDE, "lon": LONGITUDE, "eyeHeightM": EYE_HEIGHT_M},
        "attribution": "© OpenStreetMap contributors",
        "license": "https://opendatacommons.org/licenses/odbl/1-0/",
        "coastlines": serialize_lines(coastlines),
        "inland": serialize_lines(inland),
        "seaRings": serialize_lines(rings),
    }
    args.output.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Exported {len(coastlines)} coastlines, {len(inland)} inland lines and {len(rings)} sea arcs")


if __name__ == "__main__":
    main()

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
    resolve_water_scan_radius_km,
    sample_water_overlay_points,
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
    parser.add_argument("--latitude", type=float, default=LATITUDE)
    parser.add_argument("--longitude", type=float, default=LONGITUDE)
    parser.add_argument("--inland-scope", default="earth_+35.6569_+139.7460_r16.00")
    parser.add_argument("--inland-only", action="store_true")
    parser.add_argument(
        "--include-distant-sea", action="store_true",
        help="include sea surface arcs to the altitude-dependent horizon, even with --inland-only",
    )
    parser.add_argument(
        "--eye-height", type=float, default=EYE_HEIGHT_M,
        help="observer eye height above the ground in metres (default: 1.7)",
    )
    args = parser.parse_args()
    snapshot = load_water_overlay_cache(
        args.inland_scope, cache_root=args.cache / "water_overlay"
    )
    if snapshot is None:
        parser.error(f"Inland-water snapshot is missing: {args.inland_scope}")

    radius_km = DEFAULT_WATER_BOUNDARY_RADIUS_KM
    bbox = build_download_bbox(
        lat_deg=args.latitude, lon_deg=args.longitude, radius_km=radius_km + 10.0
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

    ground_m = ground_elevation(args.latitude, args.longitude)
    view = {
        "observer_lat_deg": args.latitude,
        "observer_lon_deg": args.longitude,
        "observer_height_m": ground_m + args.eye_height,
        "max_distance_km": radius_km,
    }
    coastlines = [] if args.inland_only else load_coastline_overlay_polylines(**view)
    inland = build_water_overlay_polylines(
        snapshot.footprints,
        **view,
        fallback_surface_height_m=ground_m,
        target_ground_elevation_m_sampler=ground_elevation,
    )
    inland = [line for line in inland if line.water_category != "coastline"]
    inland_samples = sample_water_overlay_points(
        snapshot.footprints,
        observer_lat_deg=args.latitude,
        observer_lon_deg=args.longitude,
        observer_height_m=ground_m + args.eye_height,
        fallback_surface_height_m=ground_m,
        target_ground_elevation_m_sampler=ground_elevation,
        max_distance_km=resolve_water_scan_radius_km(ground_m + args.eye_height),
    )
    inland_rings = build_water_surface_ring_polylines(inland_samples)
    rings = []
    if not args.inland_only or args.include_distant_sea:
        sea_view = {**view, "max_distance_km": resolve_water_scan_radius_km(ground_m + args.eye_height)}
        rings = build_water_surface_ring_polylines(sample_water_surface_interface_points(**sea_view))
    if not inland or (not args.inland_only and (not coastlines or not rings)) or (args.include_distant_sea and not rings):
        parser.error("Expected water geometry in the desktop cache")

    data = {
        "observer": {"lat": args.latitude, "lon": args.longitude, "eyeHeightM": args.eye_height},
        "attribution": "© OpenStreetMap contributors",
        "license": "https://opendatacommons.org/licenses/odbl/1-0/",
        "coastlines": serialize_lines(coastlines),
        "inland": serialize_lines(inland),
        "inlandRings": serialize_lines(inland_rings),
        "seaRings": serialize_lines(rings),
    }
    args.output.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Exported {len(coastlines)} coastlines, {len(inland)} inland lines, "
          f"{len(inland_rings)} inland arcs and {len(rings)} sea arcs")


if __name__ == "__main__":
    main()

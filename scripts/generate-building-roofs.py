"""Export roof polygons from locally prepared PLATEAU or Overture tiles."""

import argparse
import heapq
import json
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from zstarview.data.building_source import select_prepared_building_source
from zstarview.data.derived_tile_cache import (
    parse_derived_tile_buildings,
    select_derived_tile_envelopes,
)
from zstarview.data.urban_outline_common import (
    bbox_min_distance_m,
    make_local_transformer,
    project_ring_xy,
)
from zstarview.data.urban_outline_from_buildings import (
    DETAILED_ROOF_MIN_BUILDING_HEIGHT_M,
    _urban_outline_ring_candidate_score,
    ring_contains_origin_xy,
)
from zstarview.terrain.dem import (
    GeoTiffDem,
    build_download_bbox,
    collect_copernicus_tile_keys,
)
from zstarview.urban_outline_layer import (
    _merge_building_footprints,
    _representative_point_lonlat,
)

LATITUDE = 35.681236
LONGITUDE = 139.767125
EYE_HEIGHT_M = 1.7
RADIUS_KM = 2.5
MAX_BUILDINGS = 500


def rank_buildings(buildings, transformer, exclude_within_m=0.0):
    for building in buildings:
        rings = [
            project_ring_xy(ring, transformer)
            for ring in building.rings_lonlat
            if len(ring) >= 4
        ]
        if not rings or any(ring_contains_origin_xy(ring) for ring in rings):
            continue
        distance = min(bbox_min_distance_m(ring) for ring in rings)
        if distance < exclude_within_m or distance > RADIUS_KM * 1000:
            continue
        score = _urban_outline_ring_candidate_score(
            building=building, ring_xy=rings[0], building_distance_m=distance
        )
        if score > 0:
            yield score, building, rings


def roof_ring(ring, heights, observer_elevation):
    points = [
        [round(float(east), 2), round(float(north), 2),
         round(float(height) - observer_elevation, 2)]
        for (east, north), height in zip(ring, heights, strict=True)
    ]
    if points[0] == points[-1]:
        points.pop()
    return points


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--latitude", type=float, default=LATITUDE)
    parser.add_argument("--longitude", type=float, default=LONGITUDE)
    parser.add_argument("--overture-dir", action="append", type=Path, default=[])
    parser.add_argument(
        "--eye-height", type=float, default=EYE_HEIGHT_M,
        help="observer eye height above the ground in metres (default: 1.7)",
    )
    parser.add_argument(
        "--exclude-within-m", type=float, default=0.0,
        help="skip buildings closer than this, such as the observer's own tower",
    )
    args = parser.parse_args()
    scope = {
        "observer_lat_deg": args.latitude,
        "observer_lon_deg": args.longitude,
        "radius_km": RADIUS_KM,
    }
    source_name = "Overture Maps Buildings"
    directories = args.overture_dir
    if not directories:
        source_name = "Project PLATEAU"
        directories = select_prepared_building_source(
            **scope, plateau_root_dir=args.cache / "plateau_buildings"
        ).derived_dirs
    tiles = [
        envelope.path for directory in directories
        for envelope in select_derived_tile_envelopes(directory, **scope)
    ]
    buildings = _merge_building_footprints(tuple(
        building for tile in tiles for building in parse_derived_tile_buildings(tile)
    ))
    transformer = make_local_transformer(SimpleNamespace(
        latitude_deg=args.latitude, longitude_deg=args.longitude
    ))
    ranked = heapq.nlargest(MAX_BUILDINGS, rank_buildings(buildings, transformer, args.exclude_within_m), key=lambda item: item[0])
    if not ranked:
        parser.error("No prepared buildings near the observer")

    bbox = build_download_bbox(
        lat_deg=args.latitude, lon_deg=args.longitude, radius_km=RADIUS_KM + 5
    )
    dem = GeoTiffDem(
        [args.cache / "copernicus-dem" / key for key in collect_copernicus_tile_keys(bbox)],
        default_elevation_m=0.0,
    )
    try:
        grid = dem.build_grid(bbox)
    finally:
        dem.close()
    locations = [(args.longitude, args.latitude)] + [
        _representative_point_lonlat(b) for _, b, _ in ranked
    ]
    lon, lat = np.asarray(locations).T
    ground_heights = grid.sample_lonlat(lon, lat)
    observer_elevation = ground_heights[0] + args.eye_height

    roofs = []
    for (_, building, rings), ground in zip(ranked, ground_heights[1:], strict=True):
        if (building.geometry_lod >= 2 and building.roof_surfaces_lonlat
                and building.height_m >= DETAILED_ROOF_MIN_BUILDING_HEIGHT_M):
            for surface in building.roof_surfaces_lonlat:
                if len(surface) >= 4:
                    ring = project_ring_xy(surface, transformer)
                    elevations = [elevation for _, _, elevation in surface]
                    roofs.append([roof_ring(ring, elevations, observer_elevation)])
        else:
            height = ground + building.height_m
            roofs.append([roof_ring(ring, [height] * len(ring), observer_elevation) for ring in rings])

    data = {
        "observer": {"lat": args.latitude, "lon": args.longitude, "eyeHeightM": args.eye_height},
        "source": f"{source_name}, processed by zstarview",
        "buildingCount": len(ranked),
        "roofs": roofs,
    }
    args.output.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
    print(f"Exported {len(roofs)} roof polygons from {len(ranked)} buildings")


if __name__ == "__main__":
    main()

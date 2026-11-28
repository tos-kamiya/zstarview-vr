"""Export a terrain horizon using the desktop zstarview DEM cache."""

import argparse
import json
from pathlib import Path

import numpy as np
from zstarview.terrain.dem import (
    WGS84_GEOD,
    GeoTiffDem,
    build_download_bbox,
    collect_copernicus_tile_keys,
)
from zstarview.terrain.horizon import (
    EARTH_MEAN_RADIUS_M,
    ObserverLocation,
    build_distance_samples,
    compute_horizon_layers,
)

MAX_DISTANCE_KM = 128.0
AZIMUTH_STEP_DEG = 0.5


def profile_samples(profile):
    count = round(360.0 / AZIMUTH_STEP_DEG)
    altitudes = [None] * count
    distances = [None] * count
    for point in profile:
        index = round(point.azimuth_deg / AZIMUTH_STEP_DEG)
        altitudes[index] = round(point.altitude_deg, 4)
        distances[index] = round(point.distance_m)
    return altitudes, distances


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("latitude", type=float)
    parser.add_argument("longitude", type=float)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--min-distance-m", type=float, default=1000.0)
    parser.add_argument(
        "--eye-height", type=float, default=1.7,
        help="observer eye height above the ground in metres (default: 1.7)",
    )
    args = parser.parse_args()
    bounds = build_download_bbox(
        lat_deg=args.latitude, lon_deg=args.longitude, radius_km=MAX_DISTANCE_KM + 10.0
    )
    tiles = [args.cache / key for key in collect_copernicus_tile_keys(bounds)]
    cached_tiles = [tile for tile in tiles if tile.is_file()]
    for tile in tiles:
        if not tile.is_file():
            print(f"No cached tile (treated as sea level): {tile.name}")

    dem = GeoTiffDem(cached_tiles, default_elevation_m=0.0)
    try:
        grid = dem.build_grid(bounds)
        ground = grid.sample_lonlat(
            np.array([args.longitude]), np.array([args.latitude])
        ).item()
        observer = ObserverLocation(args.latitude, args.longitude, ground, args.eye_height)
        distances = build_distance_samples(MAX_DISTANCE_KM, 60.0)
        layers = compute_horizon_layers(
            dem_grid=grid,
            geod=WGS84_GEOD,
            observer=observer,
            azimuth_step_deg=AZIMUTH_STEP_DEG,
            distance_samples_m=distances[distances >= args.min_distance_m],
            dem_resampling="bilinear",
            earth_radius_m=EARTH_MEAN_RADIUS_M,
            refraction_coefficient=0.13,
        )
    finally:
        dem.close()

    main_altitudes, main_distances = profile_samples(layers.main_profile)
    secondary = [profile_samples(profile) for profile in layers.secondary_layers]
    data = {
        "source": "Copernicus DEM GLO-90",
        "observer": {"lat": args.latitude, "lon": args.longitude, "eyeHeightM": args.eye_height},
        "azimuthStepDeg": AZIMUTH_STEP_DEG,
        "altitudesDeg": main_altitudes,
        "distancesM": main_distances,
        "secondaryAltitudesDeg": [altitudes for altitudes, _ in secondary],
        "secondaryDistancesM": [distances for _, distances in secondary],
    }
    args.output.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

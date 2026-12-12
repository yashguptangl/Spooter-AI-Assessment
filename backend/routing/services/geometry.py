"""Geometry utilities for Haversine distance and checkpoint sampling."""

import math
from datetime import datetime, timedelta


EARTH_RADIUS_MILES = 3958.8


def haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two (lat, lon) points in miles."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)

    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return 2 * EARTH_RADIUS_MILES * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def sample_route_checkpoints(
    coordinates_lonlat: list[list[float]],
    total_distance_miles: float,
    total_duration_minutes: float,
    departure_dt: datetime,
    interval_miles: int = 25,
) -> list[dict]:
    """
    Sample checkpoints along a GeoJSON LineString ([lon, lat]) every `interval_miles`
    (10, 25, or 50 miles), including start (mile 0) and destination.
    Computes interpolated ETA at each checkpoint.
    """
    if not coordinates_lonlat:
        return []

    # Build cumulative distance table along polyline
    cum_miles = [0.0]
    for i in range(1, len(coordinates_lonlat)):
        lon1, lat1 = coordinates_lonlat[i - 1]
        lon2, lat2 = coordinates_lonlat[i]
        cum_miles.append(cum_miles[-1] + haversine_miles(lat1, lon1, lat2, lon2))

    poly_total = cum_miles[-1] if cum_miles[-1] > 0 else max(total_distance_miles, 0.1)
    scale = (total_distance_miles / poly_total) if poly_total > 0 else 1.0

    # Target mile markers: 0, interval, 2*interval, ..., total_distance_miles
    targets = [0.0]
    m = float(interval_miles)
    while m < total_distance_miles - 1.0:
        targets.append(m)
        m += interval_miles
    if total_distance_miles > 0.5:
        targets.append(round(total_distance_miles, 1))

    checkpoints = []
    seg_idx = 0
    for target_mile in targets:
        raw_target = target_mile / scale if scale > 0 else target_mile
        while seg_idx < len(cum_miles) - 2 and cum_miles[seg_idx + 1] < raw_target:
            seg_idx += 1

        seg_start = cum_miles[seg_idx]
        seg_end = cum_miles[seg_idx + 1] if seg_idx + 1 < len(cum_miles) else seg_start
        seg_len = seg_end - seg_start
        t = (raw_target - seg_start) / seg_len if seg_len > 0 else 0.0
        t = max(0.0, min(1.0, t))

        lon1, lat1 = coordinates_lonlat[seg_idx]
        lon2, lat2 = coordinates_lonlat[min(seg_idx + 1, len(coordinates_lonlat) - 1)]
        lat = lat1 + t * (lat2 - lat1)
        lon = lon1 + t * (lon2 - lon1)

        frac = (target_mile / total_distance_miles) if total_distance_miles > 0 else 0.0
        eta_minutes = frac * total_duration_minutes
        eta_dt = departure_dt + timedelta(minutes=eta_minutes)

        checkpoints.append(
            {
                "mile": round(target_mile, 1),
                "lat": round(lat, 5),
                "lon": round(lon, 5),
                "eta": eta_dt.isoformat(),
                "eta_minutes": round(eta_minutes, 1),
            }
        )

    return checkpoints

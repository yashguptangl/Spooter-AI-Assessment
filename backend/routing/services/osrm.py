"""OSRM routing service to generate 3 alternative truck/driving routes."""

import math
import time
import requests

OSRM_BASE_URL = "https://router.project-osrm.org/route/v1/driving"
METERS_TO_MILES = 0.000621371


def _query_osrm(coords: list[tuple[float, float]], alternatives: int = 3) -> list[dict]:
    """Query OSRM with list of (lat, lon) tuples and automatic retry on timeout."""
    coord_str = ";".join(f"{lon},{lat}" for lat, lon in coords)
    url = f"{OSRM_BASE_URL}/{coord_str}"
    last_exc = None
    for attempt in range(3):
        try:
            resp = requests.get(
                url,
                params={
                    "alternatives": str(alternatives),
                    "overview": "full",
                    "geometries": "geojson",
                    "steps": "false",
                },
                timeout=30,
            )
            resp.raise_for_status()
            data = resp.json()
            if data.get("code") != "Ok":
                return []
            return data.get("routes", [])
        except requests.RequestException as exc:
            last_exc = exc
            if attempt < 2:
                time.sleep(1.0 * (attempt + 1))
    raise last_exc


def _via_point(origin: dict, destination: dict, offset_sign: int, factor: float = 0.12) -> tuple[float, float]:
    """Compute a perpendicular midpoint offset to force an alternative corridor if OSRM returns <3."""
    lat1, lon1 = origin["lat"], origin["lon"]
    lat2, lon2 = destination["lat"], destination["lon"]
    mid_lat = (lat1 + lat2) / 2.0
    mid_lon = (lon1 + lon2) / 2.0

    dlat = lat2 - lat1
    dlon = lon2 - lon1
    length = math.hypot(dlat, dlon) or 1.0

    # Perpendicular vector
    perp_lat = -dlon / length
    perp_lon = dlat / length
    offset = length * factor * offset_sign
    return (mid_lat + perp_lat * offset, mid_lon + perp_lon * offset)


def fetch_three_routes(origin: dict, destination: dict) -> list[dict]:
    """
    Fetch up to 3 distinct route options between origin and destination.
    If OSRM returns fewer than 3 alternatives, generate via-point routes.
    """
    raw_routes = _query_osrm(
        [(origin["lat"], origin["lon"]), (destination["lat"], destination["lon"])],
        alternatives=3,
    )

    seen_signatures = set()
    routes = []

    def add_route(r: dict, label: str):
        dist_miles = round(r["distance"] * METERS_TO_MILES, 1)
        dur_minutes = round(r["duration"] / 60.0, 1)
        sig = (round(dist_miles, 0), round(dur_minutes, 0))
        if sig in seen_signatures:
            return False
        seen_signatures.add(sig)
        routes.append(
            {
                "id": f"route-{len(routes) + 1}",
                "name": label,
                "distance_miles": dist_miles,
                "duration_minutes": dur_minutes,
                "geometry": r["geometry"]["coordinates"],  # [[lon, lat], ...]
            }
        )
        return True

    for idx, r in enumerate(raw_routes):
        if len(routes) >= 3:
            break
        add_route(r, f"Route {len(routes) + 1}" + (" (Primary)" if idx == 0 else " (Alternative)"))

    # Ensure 3 route options if OSRM returned fewer than 3
    for sign in (1, -1, 2, -2):
        if len(routes) >= 3:
            break
        via = _via_point(origin, destination, offset_sign=sign, factor=0.10 * abs(sign))
        try:
            via_routes = _query_osrm(
                [(origin["lat"], origin["lon"]), via, (destination["lat"], destination["lon"])],
                alternatives=1,
            )
            if via_routes:
                add_route(via_routes[0], f"Route {len(routes) + 1} (Corridor Alt)")
        except requests.RequestException:
            continue

    return routes[:3]

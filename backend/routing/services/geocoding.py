"""Geocoding service using OpenStreetMap Nominatim API."""

import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "SpotterWeatherTruckRouting/1.0"}


def geocode_location(query: str, limit: int = 5) -> list[dict]:
    """Geocode a place name or address into lat/lon candidates."""
    resp = requests.get(
        NOMINATIM_URL,
        params={
            "q": query,
            "format": "json",
            "limit": limit,
            "addressdetails": 1,
            "countrycodes": "in",
            "accept-language": "en",
        },
        headers=HEADERS,
        timeout=10,
    )
    resp.raise_for_status()
    results = []
    for item in resp.json():
        results.append(
            {
                "display_name": item.get("display_name", query),
                "lat": float(item["lat"]),
                "lon": float(item["lon"]),
                "country": item.get("address", {}).get("country", ""),
            }
        )
    return results


def resolve_single_location(query: str) -> dict:
    """Resolve a location string (or 'lat,lon' pair) to a single {display_name, lat, lon}."""
    stripped = query.strip()
    if "," in stripped:
        parts = [p.strip() for p in stripped.split(",")]
        if len(parts) == 2:
            try:
                lat, lon = float(parts[0]), float(parts[1])
                if -90 <= lat <= 90 and -180 <= lon <= 180:
                    return {"display_name": f"{lat:.4f}, {lon:.4f}", "lat": lat, "lon": lon}
            except ValueError:
                pass

    matches = geocode_location(stripped, limit=1)
    if not matches:
        raise ValueError(f"Could not geocode location: '{query}'")
    return matches[0]

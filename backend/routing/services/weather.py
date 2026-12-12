"""Open-Meteo weather forecast service for checkpoints and 0-48h corridor heatmap."""

from datetime import datetime, timedelta, timezone
import requests
from .risk import evaluate_checkpoint_risk

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
CM_TO_INCHES = 1.0 / 2.54


def _parse_iso_utc(dt_str: str) -> datetime:
    dt = datetime.fromisoformat(dt_str.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def fetch_weather_for_points(points: list[tuple[float, float]]) -> list[dict]:
    """
    Batch-fetch hourly weather forecasts (up to 7 days / 168h) from Open-Meteo
    for a list of (lat, lon) coordinates.
    """
    if not points:
        return []

    # Open-Meteo supports comma-separated lat/lon lists (chunked to 50 points per request)
    all_results = []
    chunk_size = 50
    for i in range(0, len(points), chunk_size):
        chunk = points[i : i + chunk_size]
        lats = ",".join(f"{lat:.4f}" for lat, _ in chunk)
        lons = ",".join(f"{lon:.4f}" for _, lon in chunk)

        resp = requests.get(
            OPEN_METEO_URL,
            params={
                "latitude": lats,
                "longitude": lons,
                "hourly": "temperature_2m,rain,snowfall,wind_speed_10m,weather_code",
                "wind_speed_unit": "mph",
                "precipitation_unit": "inch",
                "temperature_unit": "fahrenheit",
                "forecast_days": 4,
                "timezone": "UTC",
            },
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()
        if isinstance(data, list):
            all_results.extend(data)
        else:
            all_results.append(data)

    return all_results


def _extract_hour_weather(hourly: dict, target_dt: datetime) -> dict:
    """Find the closest hourly forecast entry to target_dt."""
    times = hourly.get("time", [])
    if not times:
        return {
            "wind_mph": 0.0,
            "rain_in_hr": 0.0,
            "snow_in_hr": 0.0,
            "temp_f": 60.0,
            "weather_code": 0,
        }

    # Open-Meteo returns ISO strings like "2026-12-11T16:00" in UTC
    best_idx = 0
    best_diff = float("inf")
    target_naive = target_dt.astimezone(timezone.utc).replace(tzinfo=None)
    for idx, t_str in enumerate(times):
        t_dt = datetime.fromisoformat(t_str)
        diff = abs((t_dt - target_naive).total_seconds())
        if diff < best_diff:
            best_diff = diff
            best_idx = idx
        elif diff > best_diff:
            break

    wind = hourly.get("wind_speed_10m", [0.0])[best_idx] or 0.0
    rain = hourly.get("rain", [0.0])[best_idx] or 0.0
    snow_cm = hourly.get("snowfall", [0.0])[best_idx] or 0.0
    temp_f = hourly.get("temperature_2m", [60.0])[best_idx] or 60.0
    w_code = hourly.get("weather_code", [0])[best_idx] or 0

    return {
        "wind_mph": round(float(wind), 1),
        "rain_in_hr": round(float(rain), 3),
        "snow_in_hr": round(float(snow_cm) * CM_TO_INCHES, 3),
        "temp_f": round(float(temp_f), 1),
        "weather_code": int(w_code),
    }


def enrich_checkpoints_and_heatmap(
    routes: list[dict],
    departure_dt: datetime,
    load_weight_lb: float,
) -> tuple[list[dict], list[dict]]:
    """
    Fetch weather for all route checkpoints in a single batched Open-Meteo call,
    evaluate risk at each checkpoint's ETA, and build 0-48h corridor heatmap data.
    """
    unique_coords: list[tuple[float, float]] = []
    coord_index: dict[tuple[float, float], int] = {}

    for route in routes:
        for cp in route["checkpoints"]:
            key = (round(cp["lat"], 3), round(cp["lon"], 3))
            if key not in coord_index:
                coord_index[key] = len(unique_coords)
                unique_coords.append(key)

    weather_responses = fetch_weather_for_points(unique_coords)

    # Enrich each checkpoint at its specific ETA
    for route in routes:
        for cp in route["checkpoints"]:
            key = (round(cp["lat"], 3), round(cp["lon"], 3))
            w_data = weather_responses[coord_index[key]]
            hourly = w_data.get("hourly", {})
            eta_dt = _parse_iso_utc(cp["eta"])
            weather = _extract_hour_weather(hourly, eta_dt)
            risk = evaluate_checkpoint_risk(
                wind_mph=weather["wind_mph"],
                rain_in_hr=weather["rain_in_hr"],
                snow_in_hr=weather["snow_in_hr"],
                load_weight_lb=load_weight_lb,
            )
            cp["weather"] = weather
            cp.update(risk)

    # Build 0-48 hour corridor heatmap points (sampled from unique corridor points)
    heatmap_points = []
    step = max(1, len(unique_coords) // 45)  # keep ~45 corridor points for smooth 60fps rendering
    for idx in range(0, len(unique_coords), step):
        lat, lon = unique_coords[idx]
        hourly = weather_responses[idx].get("hourly", {})
        hourly_risks = []
        for h in range(49):  # 0 to 48 hours inclusive
            t_dt = departure_dt.astimezone(timezone.utc) + timedelta(hours=h)
            w = _extract_hour_weather(hourly, t_dt)
            r = evaluate_checkpoint_risk(
                wind_mph=w["wind_mph"],
                rain_in_hr=w["rain_in_hr"],
                snow_in_hr=w["snow_in_hr"],
                load_weight_lb=load_weight_lb,
            )
            hourly_risks.append(
                {
                    "hour": h,
                    "risk_score": r["risk_score"],
                    "risk_level": r["risk_level"],
                    "wind_mph": w["wind_mph"],
                    "rain_in_hr": w["rain_in_hr"],
                    "snow_in_hr": w["snow_in_hr"],
                }
            )
        heatmap_points.append({"lat": lat, "lon": lon, "hours": hourly_risks})

    return routes, heatmap_points

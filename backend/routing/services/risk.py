"""
Weather risk classification, load-weight rules, and route recommendation logic.
Implements the exact thresholds and rules from the specification.
"""

RISK_LEVELS = ["Low", "Moderate", "High", "Severe", "No Travel"]
RISK_SCORES = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5,
}


def classify_wind(wind_mph: float) -> str:
    if wind_mph >= 55:
        return "No Travel"
    if wind_mph >= 45:
        return "Severe"
    if wind_mph >= 35:
        return "High"
    if wind_mph >= 25:
        return "Moderate"
    return "Low"


def classify_rain(rain_in_hr: float) -> str:
    if rain_in_hr > 1.00:
        return "No Travel"
    if rain_in_hr >= 0.50:
        return "Severe"
    if rain_in_hr >= 0.25:
        return "High"
    if rain_in_hr >= 0.10:
        return "Moderate"
    return "Low"


def classify_snow(snow_in_hr: float) -> str:
    if snow_in_hr > 3.0:
        return "No Travel"
    if snow_in_hr >= 2.0:
        return "Severe"
    if snow_in_hr >= 1.0:
        return "High"
    if snow_in_hr >= 0.5:
        return "Moderate"
    return "Low"


def apply_load_rules(wind_mph: float, load_weight_lb: float, base_wind_risk: str) -> tuple[str, list[str]]:
    """
    Apply truck load-weight rules to wind risk:
    - >=55 mph -> No Travel for any load
    - 45-54 mph + >30,000 lb -> No Travel
    - 35-44 mph + >40,000 lb -> Severe
    """
    reasons = []
    risk = base_wind_risk

    if wind_mph >= 55:
        risk = "No Travel"
        reasons.append(f"Wind {wind_mph:.1f} mph (>=55 mph -> No Travel for any load)")
    elif 45 <= wind_mph <= 54.999 and load_weight_lb > 30000:
        risk = "No Travel"
        reasons.append(f"Wind {wind_mph:.1f} mph + load {load_weight_lb:,.0f} lb (>30,000 lb -> No Travel)")
    elif 35 <= wind_mph <= 44.999 and load_weight_lb > 40000:
        if RISK_SCORES[risk] < RISK_SCORES["Severe"]:
            risk = "Severe"
        reasons.append(f"Wind {wind_mph:.1f} mph + load {load_weight_lb:,.0f} lb (>40,000 lb -> Severe)")

    return risk, reasons


def evaluate_checkpoint_risk(
    wind_mph: float,
    rain_in_hr: float,
    snow_in_hr: float,
    load_weight_lb: float,
) -> dict:
    """Evaluate overall risk for a single checkpoint."""
    base_wind_risk = classify_wind(wind_mph)
    wind_risk, load_reasons = apply_load_rules(wind_mph, load_weight_lb, base_wind_risk)
    rain_risk = classify_rain(rain_in_hr)
    snow_risk = classify_snow(snow_in_hr)

    candidates = [
        (wind_risk, f"Wind {wind_mph:.1f} mph ({wind_risk})"),
        (rain_risk, f"Rain {rain_in_hr:.2f} in/hr ({rain_risk})"),
        (snow_risk, f"Snow {snow_in_hr:.2f} in/hr ({snow_risk})"),
    ]
    overall_risk = max(candidates, key=lambda item: RISK_SCORES[item[0]])[0]
    overall_score = RISK_SCORES[overall_risk]

    reasons = list(load_reasons)
    if not reasons:
        if overall_risk == "Low":
            reasons.append("Clear/Low-risk conditions")
        else:
            for r_level, desc in candidates:
                if r_level == overall_risk:
                    reasons.append(desc)

    return {
        "risk_level": overall_risk,
        "risk_score": overall_score,
        "wind_risk": wind_risk,
        "rain_risk": rain_risk,
        "snow_risk": snow_risk,
        "reasons": reasons,
    }


def summarize_route_risk(checkpoints: list[dict], total_distance_miles: float) -> dict:
    """
    Compute mileage breakdown by risk level and average risk score.
    Each checkpoint represents a segment of the route.
    """
    if not checkpoints:
        return {
            "no_travel_miles": 0.0,
            "severe_miles": 0.0,
            "high_miles": 0.0,
            "moderate_miles": 0.0,
            "low_miles": round(total_distance_miles, 1),
            "avg_risk_score": 1.0,
            "max_risk_level": "Low",
        }

    counts = {level: 0.0 for level in RISK_LEVELS}
    n = len(checkpoints)
    for i, cp in enumerate(checkpoints):
        if i < n - 1:
            seg_miles = max(0.0, checkpoints[i + 1]["mile"] - cp["mile"])
        else:
            seg_miles = max(0.0, total_distance_miles - cp["mile"])
        counts[cp["risk_level"]] += seg_miles

    avg_score = sum(cp["risk_score"] for cp in checkpoints) / n
    max_level = max(checkpoints, key=lambda cp: cp["risk_score"])["risk_level"]

    return {
        "no_travel_miles": round(counts["No Travel"], 1),
        "severe_miles": round(counts["Severe"], 1),
        "high_miles": round(counts["High"], 1),
        "moderate_miles": round(counts["Moderate"], 1),
        "low_miles": round(counts["Low"], 1),
        "avg_risk_score": round(avg_score, 2),
        "max_risk_level": max_level,
    }


def rank_routes(routes: list[dict]) -> list[dict]:
    """
    Rank routes according to PDF recommendation rules:
    1. Fewest No Travel miles (implicit safety)
    2. Fewest Severe miles
    3. Fewest High miles
    4. Lowest average risk
    5. Shortest travel time
    """
    sorted_routes = sorted(
        routes,
        key=lambda r: (
            r["summary"]["no_travel_miles"],
            r["summary"]["severe_miles"],
            r["summary"]["high_miles"],
            r["summary"]["avg_risk_score"],
            r["duration_minutes"],
        ),
    )
    for idx, route in enumerate(sorted_routes):
        route["recommendation_rank"] = idx + 1
        route["recommended"] = idx == 0
    return sorted_routes

"""API views for Weather-Aware Truck Routing."""

from datetime import datetime, timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .services.geocoding import geocode_location, resolve_single_location
from .services.osrm import fetch_three_routes
from .services.geometry import sample_route_checkpoints
from .services.weather import enrich_checkpoints_and_heatmap
from .services.risk import summarize_route_risk, rank_routes
from .models import TripSearch


@api_view(["GET"])
def health_check(request):
    return Response({"status": "ok", "service": "weather-aware-truck-routing"})


@api_view(["GET"])
def geocode_view(request):
    q = request.query_params.get("q", "").strip()
    if len(q) < 2:
        return Response({"results": []})
    try:
        results = geocode_location(q, limit=5)
        return Response({"results": results})
    except Exception as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


@api_view(["POST"])
def analyze_routes_view(request):
    """
    Analyze 3 alternative truck routes between origin and destination.
    Expected JSON body:
    {
        "origin": "Chicago, IL",
        "destination": "Denver, CO",
        "departure_time": "2026-12-12T08:00:00Z",
        "load_weight": 35000,
        "interval_miles": 25
    }
    """
    data = request.data
    origin_input = str(data.get("origin", "")).strip()
    dest_input = str(data.get("destination", "")).strip()
    departure_str = str(data.get("departure_time", "")).strip()

    if not origin_input or not dest_input:
        return Response(
            {"error": "Both 'origin' and 'destination' are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        load_weight = float(data.get("load_weight", 0))
        if load_weight < 0:
            raise ValueError("load_weight must be >= 0")
    except (TypeError, ValueError) as exc:
        return Response({"error": f"Invalid load_weight: {exc}"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        interval_miles = int(data.get("interval_miles", 25))
        if interval_miles not in (10, 25, 50):
            return Response(
                {"error": "interval_miles must be 10, 25, or 50."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    except (TypeError, ValueError):
        return Response(
            {"error": "interval_miles must be 10, 25, or 50."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if departure_str:
        try:
            departure_dt = datetime.fromisoformat(departure_str.replace("Z", "+00:00"))
            if departure_dt.tzinfo is None:
                departure_dt = departure_dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return Response(
                {"error": "Invalid departure_time format. Use ISO 8601."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    else:
        departure_dt = datetime.now(timezone.utc)

    try:
        origin = resolve_single_location(origin_input)
        destination = resolve_single_location(dest_input)
    except ValueError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        return Response({"error": f"Geocoding failed: {exc}"}, status=status.HTTP_502_BAD_GATEWAY)

    try:
        routes = fetch_three_routes(origin, destination)
        if not routes:
            return Response(
                {"error": "No driving routes found between origin and destination."},
                status=status.HTTP_404_NOT_FOUND,
            )
    except Exception as exc:
        return Response({"error": f"Routing API failed: {exc}"}, status=status.HTTP_502_BAD_GATEWAY)

    for route in routes:
        route["checkpoints"] = sample_route_checkpoints(
            coordinates_lonlat=route["geometry"],
            total_distance_miles=route["distance_miles"],
            total_duration_minutes=route["duration_minutes"],
            departure_dt=departure_dt,
            interval_miles=interval_miles,
        )

    try:
        routes, heatmap = enrich_checkpoints_and_heatmap(routes, departure_dt, load_weight)
    except Exception as exc:
        return Response({"error": f"Weather API failed: {exc}"}, status=status.HTTP_502_BAD_GATEWAY)

    for route in routes:
        route["summary"] = summarize_route_risk(route["checkpoints"], route["distance_miles"])

    ranked_routes = rank_routes(routes)

    # Persist trip search to database (Supabase PostgreSQL or SQLite)
    rec = ranked_routes[0]
    TripSearch.objects.create(
        origin_name=origin["display_name"],
        destination_name=destination["display_name"],
        departure_time=departure_dt,
        load_weight_lb=load_weight,
        interval_miles=interval_miles,
        recommended_route_name=rec["name"],
        recommended_distance_miles=rec["distance_miles"],
        recommended_duration_minutes=rec["duration_minutes"],
        recommended_avg_risk=rec["summary"]["avg_risk_score"],
    )

    return Response(
        {
            "origin": origin,
            "destination": destination,
            "departure_time": departure_dt.isoformat(),
            "load_weight": load_weight,
            "interval_miles": interval_miles,
            "routes": ranked_routes,
            "heatmap": heatmap,
        }
    )


@api_view(["GET"])
def trip_history_view(request):
    """Return the 10 most recent analyzed trips from the database."""
    trips = TripSearch.objects.all()[:10]
    data = [
        {
            "id": t.id,
            "origin_name": t.origin_name,
            "destination_name": t.destination_name,
            "departure_time": t.departure_time.isoformat(),
            "load_weight_lb": t.load_weight_lb,
            "interval_miles": t.interval_miles,
            "recommended_route_name": t.recommended_route_name,
            "recommended_distance_miles": t.recommended_distance_miles,
            "recommended_duration_minutes": t.recommended_duration_minutes,
            "recommended_avg_risk": t.recommended_avg_risk,
            "created_at": t.created_at.isoformat(),
        }
        for t in trips
    ]
    return Response({"trips": data})

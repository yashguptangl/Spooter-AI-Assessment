from django.urls import path
from .views import health_check, geocode_view, analyze_routes_view, trip_history_view

urlpatterns = [
    path("health/", health_check, name="health"),
    path("geocode/", geocode_view, name="geocode"),
    path("routes/analyze/", analyze_routes_view, name="analyze-routes"),
    path("trips/history/", trip_history_view, name="trip-history"),
]

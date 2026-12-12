from django.db import models


class TripSearch(models.Model):
    """Persists each analyzed truck trip to PostgreSQL (Supabase) or SQLite."""

    origin_name = models.CharField(max_length=255)
    destination_name = models.CharField(max_length=255)
    departure_time = models.DateTimeField()
    load_weight_lb = models.FloatField()
    interval_miles = models.IntegerField(default=25)
    recommended_route_name = models.CharField(max_length=120)
    recommended_distance_miles = models.FloatField()
    recommended_duration_minutes = models.FloatField()
    recommended_avg_risk = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.origin_name} -> {self.destination_name} ({self.recommended_route_name})"

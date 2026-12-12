from datetime import datetime, timezone
from django.test import SimpleTestCase
from rest_framework.test import APIClient

from .services.risk import (
    classify_wind,
    classify_rain,
    classify_snow,
    evaluate_checkpoint_risk,
    rank_routes,
)
from .services.geometry import sample_route_checkpoints


class RiskClassificationTests(SimpleTestCase):
    def test_wind_thresholds(self):
        self.assertEqual(classify_wind(24.9), "Low")
        self.assertEqual(classify_wind(25.0), "Moderate")
        self.assertEqual(classify_wind(34.0), "Moderate")
        self.assertEqual(classify_wind(35.0), "High")
        self.assertEqual(classify_wind(44.0), "High")
        self.assertEqual(classify_wind(45.0), "Severe")
        self.assertEqual(classify_wind(54.0), "Severe")
        self.assertEqual(classify_wind(55.0), "No Travel")

    def test_rain_thresholds(self):
        self.assertEqual(classify_rain(0.09), "Low")
        self.assertEqual(classify_rain(0.10), "Moderate")
        self.assertEqual(classify_rain(0.25), "High")
        self.assertEqual(classify_rain(0.50), "Severe")
        self.assertEqual(classify_rain(1.01), "No Travel")

    def test_snow_thresholds(self):
        self.assertEqual(classify_snow(0.4), "Low")
        self.assertEqual(classify_snow(0.5), "Moderate")
        self.assertEqual(classify_snow(1.0), "High")
        self.assertEqual(classify_snow(2.0), "Severe")
        self.assertEqual(classify_snow(3.1), "No Travel")

    def test_load_rules(self):
        # >=55 mph -> No Travel for any load
        r1 = evaluate_checkpoint_risk(55.0, 0.0, 0.0, 5000)
        self.assertEqual(r1["risk_level"], "No Travel")

        # 45-54 mph + >30,000 lb -> No Travel
        r2 = evaluate_checkpoint_risk(48.0, 0.0, 0.0, 35000)
        self.assertEqual(r2["risk_level"], "No Travel")
        r2_light = evaluate_checkpoint_risk(48.0, 0.0, 0.0, 25000)
        self.assertEqual(r2_light["risk_level"], "Severe")

        # 35-44 mph + >40,000 lb -> Severe
        r3 = evaluate_checkpoint_risk(38.0, 0.0, 0.0, 45000)
        self.assertEqual(r3["risk_level"], "Severe")
        r3_light = evaluate_checkpoint_risk(38.0, 0.0, 0.0, 35000)
        self.assertEqual(r3_light["risk_level"], "High")

    def test_route_ranking(self):
        routes = [
            {
                "id": "r1",
                "duration_minutes": 100,
                "summary": {
                    "no_travel_miles": 0.0,
                    "severe_miles": 20.0,
                    "high_miles": 0.0,
                    "avg_risk_score": 1.5,
                },
            },
            {
                "id": "r2",
                "duration_minutes": 130,
                "summary": {
                    "no_travel_miles": 0.0,
                    "severe_miles": 0.0,
                    "high_miles": 10.0,
                    "avg_risk_score": 1.2,
                },
            },
            {
                "id": "r3",
                "duration_minutes": 110,
                "summary": {
                    "no_travel_miles": 0.0,
                    "severe_miles": 0.0,
                    "high_miles": 10.0,
                    "avg_risk_score": 1.1,
                },
            },
        ]
        ranked = rank_routes(routes)
        self.assertEqual(ranked[0]["id"], "r3")
        self.assertTrue(ranked[0]["recommended"])
        self.assertEqual(ranked[1]["id"], "r2")
        self.assertEqual(ranked[2]["id"], "r1")


class GeometrySamplingTests(SimpleTestCase):
    def test_sample_checkpoints_25_miles(self):
        coords = [[-87.6298, 41.8781], [-89.6501, 39.7817]]
        dep = datetime(2026, 12, 12, 8, 0, tzinfo=timezone.utc)
        cps = sample_route_checkpoints(coords, 100.0, 120.0, dep, interval_miles=25)
        miles = [cp["mile"] for cp in cps]
        self.assertEqual(miles, [0.0, 25.0, 50.0, 75.0, 100.0])
        self.assertEqual(cps[0]["eta_minutes"], 0.0)
        self.assertEqual(cps[-1]["eta_minutes"], 120.0)


class ApiValidationTests(SimpleTestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health(self):
        resp = self.client.get("/api/health/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_analyze_missing_fields(self):
        resp = self.client.post("/api/routes/analyze/", {}, format="json")
        self.assertEqual(resp.status_code, 400)

    def test_analyze_invalid_interval(self):
        resp = self.client.post(
            "/api/routes/analyze/",
            {"origin": "Chicago, IL", "destination": "Denver, CO", "interval_miles": 15},
            format="json",
        )
        self.assertEqual(resp.status_code, 400)

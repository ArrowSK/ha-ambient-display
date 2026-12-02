import importlib.util
from pathlib import Path
from datetime import datetime, timezone
import unittest

path = Path(__file__).resolve().parents[1] / "custom_components/ambient_display/air_quality.py"
spec = importlib.util.spec_from_file_location("air_quality", path)
aq = importlib.util.module_from_spec(spec)
spec.loader.exec_module(aq)
NOW = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)

def payload():
    return {"current": {"time": "2026-01-01T11:45", "european_aqi": 35, "pm2_5": 12, "pm10": 24},
            "current_units": {"european_aqi": "EAQI", "pm2_5": "μg/m³", "pm10": "μg/m³"}}

class AirQualityTests(unittest.TestCase):
    def test_valid(self):
        result = aq.parse(payload(), NOW)
        self.assertEqual(result["aqi"], 35)
        self.assertEqual(result["pm2_5"], 12)
        self.assertEqual(result["pm10"], 24)
    def test_units_and_null(self):
        data = payload()
        data["current_units"]["pm10"] = "AQI"
        data["current"]["pm2_5"] = None
        result = aq.parse(data, NOW)
        self.assertIsNone(result["pm10"])
        self.assertIsNone(result["pm2_5"])
    def test_bad_values_and_scale(self):
        for v in (None, float("nan"), -1, True, "35"):
            data = payload()
            data["current"]["european_aqi"] = v
            with self.assertRaises(ValueError):
                aq.parse(data, NOW)
        data = payload()
        data["current_units"]["european_aqi"] = "US AQI"
        with self.assertRaises(ValueError):
            aq.parse(data, NOW)
    def test_stale_and_future(self):
        for timestamp in ("2026-01-01T08:00", "2026-01-01T13:00", "invalid"):
            data = payload()
            data["current"]["time"] = timestamp
            with self.assertRaises(ValueError):
                aq.parse(data, NOW)
    def test_minimal_coordinates(self):
        p = aq.parameters(47.123456, 19.987654)
        self.assertEqual(p["latitude"], 47.12)
        self.assertEqual(p["longitude"], 19.99)
        self.assertEqual(set(p), {"latitude", "longitude", "current", "timezone", "timeformat"})

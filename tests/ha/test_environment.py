from types import SimpleNamespace
import unittest
from custom_components.ambient_display.environment import candidates, suggestions, use_modelled
from custom_components.ambient_display.dashboard import configuration

def state(entity_id, **attributes):
    return SimpleNamespace(entity_id=entity_id, attributes=attributes)

class EnvironmentTests(unittest.TestCase):
    def test_suggestions_do_not_guess(self):
        data = [state("weather.a"), state("weather.b"), state("sensor.aqi", device_class="aqi"),
                state("sensor.pm", device_class="pm25"), state("sensor.moon", options=["new_moon", "full_moon"]),
                state("sun.sun"), state("sensor.unrelated")]
        self.assertEqual(candidates(data)["weather"], ["weather.a", "weather.b"])
        self.assertNotIn("weather", suggestions(data))
        self.assertEqual(suggestions(data)["aqi"], "sensor.aqi")
        self.assertEqual(suggestions(data)["moon"], "sensor.moon")
        self.assertEqual(suggestions(data)["sun"], "sun.sun")
    def test_card_mapping_and_legacy(self):
        card = configuration({"weather":"weather.home","illuminance":"sensor.lux"}, "UTC")["views"][0]["cards"][0]
        self.assertEqual(card["weather"],"weather.home")
        self.assertEqual(card["illuminance"],"sensor.lux")
        self.assertNotIn("aqi",card)
        card = configuration({"aqi":"sensor.aqi","moon":"sensor.moon","sun":"sun.sun","aqi_scale":"us"}, "UTC")["views"][0]["cards"][0]
        self.assertEqual(card["aqi_scale"],"us")
        self.assertEqual(card["moon"],"sensor.moon")

    def test_provider_explicit_opt_in_and_native_precedence(self):
        self.assertFalse(use_modelled({}))
        self.assertFalse(use_modelled({"modelled_aqi": True, "aqi": "sensor.native"}))
        self.assertTrue(use_modelled({"modelled_aqi": True}))

    def test_animation_quality_mapping(self):
        card = configuration({"animation_quality":"static","sun":"sun.sun"}, "UTC")["views"][0]["cards"][0]
        self.assertEqual(card["animation_quality"],"static")
        self.assertEqual(card["sun"],"sun.sun")

    def test_malformed_options_do_not_break_setup(self):
        data = [state("sensor.bad",options=[{"value":"new_moon"}]),state("sensor.numeric",options=12),
                state("sensor.good",options=["new_moon","full_moon"])]
        self.assertEqual(suggestions(data)["moon"],"sensor.good")

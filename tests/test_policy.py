"""Unit tests for pure policy; load module without HA runtime."""
import importlib.util
import pathlib
import unittest

path = pathlib.Path(__file__).resolve().parents[1] / "custom_components/ambient_display/policy.py"
spec = importlib.util.spec_from_file_location("ambient_policy", path)
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)

class PolicyTests(unittest.TestCase):
    def test_idle_only(self):
        for state in ("idle", "off"):
            for app in (None, "", policy.BACKDROP_APP_ID):
                self.assertTrue(policy.can_start(state, app))
        for state in ("playing", "paused", "buffering", "unknown", "unavailable", "standby"):
            self.assertFalse(policy.can_start(state, None))
        for state in ("idle", "off", "playing"):
            self.assertFalse(policy.can_start(state, "OTHER_APP"))

    def test_lux_curve(self):
        self.assertAlmostEqual(policy.background_intensity(0), .03)
        self.assertAlmostEqual(policy.background_intensity(-1), .03)
        self.assertAlmostEqual(policy.background_intensity(500), 1)
        self.assertAlmostEqual(policy.background_intensity(10000), 1)
        self.assertLess(policy.background_intensity(5), policy.background_intensity(100))

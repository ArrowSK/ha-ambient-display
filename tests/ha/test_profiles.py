from types import SimpleNamespace
import unittest
from unittest.mock import patch
from custom_components.ambient_display.profiles import display_card, view_path, valid_profile, control_entities
from custom_components.ambient_display.dashboard import configuration
from custom_components.ambient_display.config_flow import profile_form

class ProfileTests(unittest.TestCase):
    def test_isolated_stable_views(self):
        settings={"displays":["a","b"],"weather":"weather.home","illuminance":"sensor.shared","animation_quality":"low",
          "profiles":{"a":{"title":"First","illuminance":"sensor.room_a","controls":["light.room_a"],"enable_controls":True},
                      "b":{"title":"Second","inherit_lux":False,"controls":["light.room_b"],"enable_controls":False}}}
        views=configuration(settings,"UTC")["views"]
        self.assertEqual(len(views),3)
        self.assertEqual(views[0]["path"],"clock")
        self.assertNotIn("controls",views[0]["cards"][0])
        self.assertEqual(views[1]["path"],view_path(settings,"a"))
        self.assertNotEqual(views[1]["path"],views[2]["path"])
        a,b=[view["cards"][0] for view in views[1:]]
        self.assertEqual(a["illuminance"],"sensor.room_a")
        self.assertNotIn("illuminance",b)
        self.assertEqual(a["controls"],["light.room_a"])
        self.assertEqual(b["controls"],[])
        self.assertEqual(a["animation_quality"],"low")
        self.assertEqual(view_path(settings,"missing"),"clock")
        self.assertEqual(view_path(settings,"a"),view_path({"profiles":{"a":{"title":"Renamed"}}},"a"))
    def test_validation(self):
        self.assertTrue(valid_profile({}))
        self.assertTrue(valid_profile({"controls":["light.room","fan.room"]}))
        self.assertFalse(valid_profile({"controls":["lock.door"]}))
        self.assertFalse(valid_profile({"controls":["light.room","light.room"]}))
        self.assertFalse(valid_profile({"controls":["light.a","light.b","light.c","light.d","light.e"]}))
        self.assertFalse(valid_profile({"min_darkness":70,"max_darkness":20}))
        self.assertFalse(valid_profile({"full_lux":0}))
        self.assertEqual(control_entities(["lock.x","light.x","light.x","script.x","switch.y"]),["light.x","switch.y"])
    def test_profile_schema_defaults(self):
        data=profile_form(None,{})({})
        self.assertEqual(data["clock_format"],"24h")
        self.assertFalse(data["enable_controls"])
        self.assertEqual(data["full_lux"],500)
        self.assertTrue(valid_profile(data))

    def test_accessible_typography(self):
        data=profile_form(None,{})({})
        self.assertEqual(data["font_family"],"system")
        self.assertEqual(data["font_color"],"white")
        self.assertFalse(valid_profile({"font_color":"#222222"}))
        self.assertFalse(valid_profile({"font_family":"remote font"}))
        self.assertTrue(valid_profile({"font_family":"mono","font_color":"amber"}))

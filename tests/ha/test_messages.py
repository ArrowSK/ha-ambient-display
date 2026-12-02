import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch
from homeassistant.exceptions import HomeAssistantError
from custom_components.ambient_display.messages import MessageSensor, enabled_profiles, resolve, SHOW_SCHEMA
from custom_components.ambient_display.profiles import valid_profile
from custom_components.ambient_display.dashboard import configuration

class MessageTests(unittest.TestCase):
    def test_explicit_opt_in_and_profile_routing(self):
        settings={"displays":["a","b"],"profiles":{"a":{"enable_messages":True},"b":{}},"message_entities":{"a":"sensor.a","b":"sensor.b"}}
        self.assertEqual(set(enabled_profiles(settings)),{"a"})
        views=configuration(settings,"UTC")["views"]
        self.assertNotIn("message_entity",views[0]["cards"][0])
        self.assertEqual(views[1]["cards"][0]["message_entity"],"sensor.a")
        self.assertNotIn("message_entity",views[2]["cards"][0])
        self.assertFalse(valid_profile({"widgets":["light.room"]}))
        self.assertFalse(valid_profile({"warning_entities":["sensor.weather"]}))
        self.assertTrue(valid_profile({"widgets":["sensor.temp"],"warning_entities":["binary_sensor.storm"]}))
    def test_target_requires_selected_opted_in_entity(self):
        entity=object()
        with patch("custom_components.ambient_display.messages.displays",return_value={"a":("media_player.a","A"),"b":("media_player.b","B")}):
            self.assertIs(resolve(None,{"a":entity},"media_player.a"),entity)
            with self.assertRaises(HomeAssistantError):
                resolve(None,{"a":entity},"media_player.b")
    def test_expiry_replacement_and_clear(self):
        sensor=MessageSensor(SimpleNamespace(entry_id="entry"),"a",{}, {})
        sensor.hass=Mock()
        with patch.object(sensor,"async_write_ha_state"), patch("custom_components.ambient_display.messages.async_call_later",side_effect=lambda *a:Mock()) as later:
            sensor.show("First","info",30)
            first=later.call_args.args[2]
            cancel=sensor._cancel
            sensor.show("Second","warning",10)
            cancel.assert_called_once()
            first(None)
            self.assertEqual(sensor.extra_state_attributes["message"],"Second")
            later.call_args.args[2](None)
            self.assertEqual(sensor.native_value,"idle")
            self.assertEqual(sensor.extra_state_attributes,{})
            sensor.show("Third","info",5)
            sensor.clear()
            self.assertEqual(sensor.native_value,"idle")
    def test_service_schema_bounds(self):
        data=SHOW_SCHEMA({"display":"media_player.a","message":"Hello"})
        self.assertEqual(data["duration"],30)
        for extra in ({"duration":301},{"message":"x"*161},{"level":"other"}):
            with self.assertRaises(Exception):
                SHOW_SCHEMA({"display":"media_player.a","message":"Hello",**extra})

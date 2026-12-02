import json
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, AsyncMock
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.core import Context, ServiceCall
from custom_components.ambient_display.diagnostics import async_get_config_entry_diagnostics
from custom_components.ambient_display.messages import register_actions

class HardeningTests(unittest.IsolatedAsyncioTestCase):
    async def test_diagnostics_are_aggregate_only(self):
        settings={"displays":["private-uuid"],"profiles":{"private-uuid":{"title":"Private Room","controls":["light.secret"],"enable_controls":True,"enable_messages":True}}}
        session=SimpleNamespace(status="private-state",cancel_timer=None,task=None)
        entry=SimpleNamespace(data=settings,options={},runtime_data={"sessions":SimpleNamespace(sessions={"private-uuid":session}),"messages":{"private-uuid":object()},"dashboard":object()})
        result=await async_get_config_entry_diagnostics(None,entry)
        self.assertEqual(result["configured_displays"],1)
        self.assertEqual(result["message_profiles"],1)
        self.assertEqual(result["session_status_counts"],{"other":1})
        for secret in ("private-uuid","Private Room","light.secret","private-state"):
            self.assertNotIn(secret,json.dumps(result))

    async def test_service_collision_does_not_replace_existing_action(self):
        hass=SimpleNamespace(services=SimpleNamespace(has_service=lambda *a:True,async_register=Mock()))
        with self.assertRaises(HomeAssistantError):
            register_actions(hass,{})
        hass.services.async_register.assert_not_called()

    async def test_actual_ha_admin_wrapper_denies_non_admin(self):
        register=Mock()
        hass=SimpleNamespace(services=SimpleNamespace(has_service=lambda *a:False,async_register=register),
            auth=SimpleNamespace(async_get_user=AsyncMock(return_value=SimpleNamespace(is_admin=False))),
            async_run_hass_job=Mock())
        register_actions(hass,{})
        wrapper=register.call_args_list[0].args[2]
        call=ServiceCall("ambient_display","show_message",{"display":"media_player.a","message":"test"},context=Context(user_id="test"))
        with self.assertRaises(Unauthorized):
            await wrapper(call)
        hass.async_run_hass_job.assert_not_called()

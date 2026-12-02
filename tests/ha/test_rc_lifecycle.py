"""Failure injection and conservative restoration against real HA imports."""
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch
from custom_components import ambient_display as integration
from custom_components.ambient_display.switch import AutoDisplay

class ReleaseLifecycleTests(unittest.IsolatedAsyncioTestCase):
    async def test_setup_failure_cleanup_even_if_platform_unload_fails(self):
        manager=SimpleNamespace(close=AsyncMock(),start=Mock())
        entry=SimpleNamespace(options={},data={"displays":["test"]})
        hass=SimpleNamespace(config_entries=SimpleNamespace(async_forward_entry_setups=AsyncMock(side_effect=RuntimeError("setup failed")),async_unload_platforms=AsyncMock(side_effect=RuntimeError("unload failed"))))
        with patch.object(integration,"management_entities",return_value={}),patch.object(integration,"SessionManager",return_value=manager),patch.object(integration,"register_dashboard",AsyncMock(return_value=("dashboard","resource"))),patch.object(integration,"unregister_dashboard",AsyncMock()) as cleanup:
            with self.assertRaises(RuntimeError):
                await integration.async_setup_entry(hass,entry)
            manager.close.assert_awaited_once()
            cleanup.assert_awaited_once_with(hass,"dashboard","resource")

    async def test_failed_unload_preserves_dashboard_but_disables_cast_manager(self):
        entry=SimpleNamespace(runtime_data={"sessions":SimpleNamespace(close=AsyncMock()),"message_actions":False,"dashboard":("dashboard","resource")})
        hass=SimpleNamespace(config_entries=SimpleNamespace(async_unload_platforms=AsyncMock(return_value=False)))
        with patch.object(integration,"unregister_dashboard",AsyncMock()) as cleanup:
            self.assertFalse(await integration.async_unload_entry(hass,entry))
            cleanup.assert_not_awaited()
            entry.runtime_data["sessions"].close.assert_awaited_once()

    async def test_restore_unknown_does_not_resume(self):
        manager=SimpleNamespace(sessions={"test":SimpleNamespace(uid="test")},allowed=True,set_enabled=Mock())
        switch=AutoDisplay(manager,"test","Test")
        with patch("homeassistant.helpers.restore_state.RestoreEntity.async_added_to_hass",AsyncMock()),patch.object(switch,"async_get_last_state",AsyncMock(return_value=SimpleNamespace(state="unknown"))):
            await switch.async_added_to_hass()
            manager.set_enabled.assert_called_once_with("test",False)

    async def test_close_precedes_platform_unload(self):
        order=[]
        async def close(): order.append("close")
        async def unload(*args):
            self.assertEqual(order,["close"])
            order.append("unload")
            return True
        entry=SimpleNamespace(runtime_data={"sessions":SimpleNamespace(close=close),"message_actions":False,"dashboard":("dashboard","resource")})
        hass=SimpleNamespace(config_entries=SimpleNamespace(async_unload_platforms=unload))
        with patch.object(integration,"unregister_dashboard",AsyncMock()):
            self.assertTrue(await integration.async_unload_entry(hass,entry))
        self.assertEqual(order,["close","unload"])

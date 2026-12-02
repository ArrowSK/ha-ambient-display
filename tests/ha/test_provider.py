"""Verify the optional platform does not initialize network access by default."""
import unittest
from unittest.mock import patch, Mock
from types import SimpleNamespace
from custom_components.ambient_display import sensor

class ProviderTests(unittest.IsolatedAsyncioTestCase):
    async def test_native_only_does_not_create_client_or_sensor(self):
        with patch.object(sensor, "async_get_clientsession") as client:
            add = Mock()
            for settings in ({}, {"modelled_aqi":True,"aqi":"sensor.native"}):
                await sensor.async_setup_entry(None, SimpleNamespace(data=settings,options={}),add)
            client.assert_not_called()
            add.assert_not_called()
    async def test_one_shared_entity_when_enabled(self):
        entry = SimpleNamespace(data={"modelled_aqi":True},options={},entry_id="test")
        with patch.object(sensor,"async_get_clientsession"), patch.object(sensor,"DataUpdateCoordinator") as coordinator:
            add=Mock()
            await sensor.async_setup_entry(None,entry,add)
            self.assertEqual(coordinator.call_count,1)
            self.assertEqual(coordinator.call_args.kwargs["update_interval"].total_seconds(),3600)
            self.assertEqual(len(add.call_args.args[0]),1)
            self.assertEqual(add.call_args.args[0][0].unique_id,"test_modelled_aqi")

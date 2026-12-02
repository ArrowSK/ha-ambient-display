"""Smoke-test actual imports and HA adapters using the upstream HA container.

This exercises the integration against installed HA APIs with controlled mocks;
it does not start a complete HA server or prove real receiver compatibility.
"""
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from custom_components.ambient_display import config_flow, dashboard, discovery
from custom_components.ambient_display.const import DASHBOARD_PATH, RESOURCE_URL
from homeassistant.exceptions import HomeAssistantError


class FakeResources:
    def __init__(self):
        self.items = []

    async def async_get_info(self):
        return {"resources": len(self.items)}

    def async_items(self):
        return list(self.items)

    async def async_create_item(self, data):
        item = {"id": "test-resource", "url": data["url"], "type": data["res_type"]}
        self.items.append(item)
        return item

    async def async_delete_item(self, item_id):
        self.items = [item for item in self.items if item["id"] != item_id]


class RuntimeSmokeTests(unittest.IsolatedAsyncioTestCase):
    async def test_dashboard_registration_cleanup_and_collision(self):
        resources = FakeResources()
        data = SimpleNamespace(dashboards={}, resources=resources)
        hass = SimpleNamespace(data={dashboard.LOVELACE_DATA: data},
                               config=SimpleNamespace(time_zone="UTC"))
        with patch.object(dashboard, "ResourceStorageCollection", FakeResources), \
             patch.object(dashboard.frontend, "async_panel_exists", return_value=False), \
             patch.object(dashboard.frontend, "async_register_built_in_panel") as register, \
             patch.object(dashboard.frontend, "async_remove_panel") as remove:
            item, resource_id = await dashboard.register_dashboard(hass, {"weather": "weather.example"})
            self.assertIs(data.dashboards[DASHBOARD_PATH], item)
            self.assertEqual(resources.items[0]["url"], RESOURCE_URL)
            config = await item.async_load(False)
            self.assertEqual(config["views"][0]["cards"][0]["weather"], "weather.example")
            self.assertEqual(config["views"][0]["cards"][0]["time_zone"], "UTC")
            self.assertEqual(register.call_count, 1)
            with self.assertRaises(HomeAssistantError):
                await dashboard.register_dashboard(hass, {})
            await dashboard.unregister_dashboard(hass, item, resource_id)
            self.assertEqual(data.dashboards, {})
            self.assertEqual(resources.items, [])
            self.assertEqual(remove.call_count, 1)

    async def test_resource_rollback_when_panel_registration_fails(self):
        resources = FakeResources()
        data = SimpleNamespace(dashboards={}, resources=resources)
        hass = SimpleNamespace(data={dashboard.LOVELACE_DATA: data},
                               config=SimpleNamespace(time_zone="UTC"))
        with patch.object(dashboard, "ResourceStorageCollection", FakeResources), \
             patch.object(dashboard.frontend, "async_panel_exists", return_value=False), \
             patch.object(dashboard.frontend, "async_register_built_in_panel", side_effect=ValueError("collision")):
            with self.assertRaises(ValueError):
                await dashboard.register_dashboard(hass, {})
            self.assertEqual(resources.items, [])
            self.assertEqual(data.dashboards, {})

    async def test_named_selection_uses_stable_id(self):
        with patch.object(config_flow, "displays", return_value={"stable-id": ("media_player.example", "Example display")}):
            schema = config_flow.form(None)
            self.assertTrue(config_flow.valid(None, schema({"displays": ["stable-id"]})))
            self.assertFalse(config_flow.valid(None, {"displays": ["wrong-id"]}))
            self.assertFalse(config_flow.valid(None, {"displays": []}))

    async def test_discovery_excludes_speakers_and_disabled_entities(self):
        def entity(uid, model, disabled=None):
            return SimpleNamespace(platform="cast", domain="media_player",
                disabled_by=disabled, device_id=uid, unique_id=uid, entity_id="media_player."+uid,
                device_class=None, original_device_class=None, name=model, original_name=model)
        entries=[entity("display","Smart Display"),entity("speaker","Nest Mini"),
                 entity("disabled","Smart Display","user")]
        devices={entry.device_id:SimpleNamespace(model=entry.name, name_by_user=None,
                                                name=entry.name) for entry in entries}
        hass=SimpleNamespace(states=SimpleNamespace(get=lambda _:None))
        with patch.object(discovery.er,"async_get",return_value=SimpleNamespace(entities={e.unique_id:e for e in entries})), \
             patch.object(discovery.dr,"async_get",return_value=SimpleNamespace(async_get=devices.get)):
            result=discovery.displays(hass)
            self.assertEqual(set(result),{"display"})
            self.assertEqual(result["display"][0],"media_player.display")

    async def test_preexisting_resource_is_not_removed(self):
        resources = FakeResources()
        resources.items = [{"id":"user-resource","url":RESOURCE_URL,"type":"module"}]
        data = SimpleNamespace(dashboards={},resources=resources)
        hass = SimpleNamespace(data={dashboard.LOVELACE_DATA:data},config=SimpleNamespace(time_zone="UTC"))
        with patch.object(dashboard,"ResourceStorageCollection",FakeResources), \
             patch.object(dashboard.frontend,"async_panel_exists",return_value=False), \
             patch.object(dashboard.frontend,"async_register_built_in_panel"), \
             patch.object(dashboard.frontend,"async_remove_panel"):
            item, owned = await dashboard.register_dashboard(hass,{})
            self.assertIsNone(owned)
            await dashboard.unregister_dashboard(hass,item,owned)
            self.assertEqual(resources.items,[{"id":"user-resource","url":RESOURCE_URL,"type":"module"}])
            self.assertEqual(data.dashboards,{})

"""Isolate version-sensitive Lovelace integration in one module."""
from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.components.lovelace.const import LOVELACE_DATA, MODE_YAML
from homeassistant.components.lovelace.dashboard import LovelaceConfig
from homeassistant.components.lovelace.resources import ResourceStorageCollection
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.json import json_bytes, json_fragment

from .profiles import display_card, view_path
from .const import CONF_DISPLAYS, CONF_PROFILES, CONF_ANIMATION_QUALITY, CONF_AQI_SCALE, ENVIRONMENT_KEYS, DASHBOARD_PATH, ICON, RESOURCE_URL, VIEW_PATH

def configuration(settings, timezone):
    card = {"type": "custom:ambient-display-clock", "time_zone": timezone}
    for key in (*ENVIRONMENT_KEYS, CONF_AQI_SCALE, CONF_ANIMATION_QUALITY, "modelled_entity"):
        if settings.get(key):
            card[key] = settings[key]
    views = [{"title": "Clock", "path": VIEW_PATH, "type": "panel", "cards": [card]}]
    for uid in settings.get(CONF_DISPLAYS, []):
        profile = settings.get(CONF_PROFILES, {}).get(uid)
        if profile is not None:
            selected = display_card(card,profile)
            if profile.get("enable_messages") is True and uid in settings.get("message_entities",{}):
                selected["message_entity"] = settings["message_entities"][uid]
            views.append({"title": profile.get("title","Display"), "path": view_path(settings,uid),
                          "type":"panel", "cards":[selected]})
    management = settings.get("management")
    if management:
        cards = [{"type":"entities", "title":"Automatic casting", "show_header_toggle":False,
                  "entities":[{"entity":management["master"],"name":"All displays"}]},
                 {"type":"markdown","content":"Automatic casting is temporarily disabled for safety. Manual Start remains available. Stop an existing Cast session using the receiver's native controls or Google Home. Removing the integration does not terminate an already launched receiver app."}]
        for row in management["rows"]:
            cards.append({"type":"entities","title":row["name"],"show_header_toggle":False,
                          "entities":[{"entity":row["auto"],"name":"Automatic casting"},{"entity":row["start"],"name":"Start display"}]})
        views.append({"title":"Controls","path":"controls","icon":"mdi:tune","cards":cards})
    return {"title":"Ambient Display","views":views}

class AmbientDashboard(LovelaceConfig):
    """Ephemeral read-only dashboard. Never write Lovelace storage files."""
    def __init__(self, hass, settings):
        super().__init__(hass, DASHBOARD_PATH, {"title": "Ambient Display"})
        self._config = configuration(settings, hass.config.time_zone)
        self._json = json_fragment(json_bytes(self._config))

    @property
    def mode(self):
        return MODE_YAML

    async def async_get_info(self):
        return {"mode": MODE_YAML, "views": len(self._config["views"])}

    async def async_load(self, force):
        return self._config

    async def async_json(self, force):
        return self._json

async def register_static(hass):
    """Serve only immutable public JS, never credentials or HA state."""
    path = Path(__file__).parent / "frontend" / "clock.js"
    await hass.http.async_register_static_paths([StaticPathConfig(RESOURCE_URL, str(path), False)])

async def register_dashboard(hass, settings):
    """Register isolated preview and resource, failing safely on collisions."""
    data = hass.data[LOVELACE_DATA]
    if DASHBOARD_PATH in data.dashboards or frontend.async_panel_exists(hass, DASHBOARD_PATH):
        raise HomeAssistantError("Ambient Display dashboard path already exists; no dashboard was overwritten.")
    resources = data.resources
    if not isinstance(resources, ResourceStorageCollection):
        raise HomeAssistantError("Ambient Display alpha requires storage-mode dashboard resources.")
    await resources.async_get_info()
    matches = [item for item in resources.async_items() if item.get("url") == RESOURCE_URL]
    if any(item.get("type") != "module" for item in matches) or len(matches) > 1:
        raise HomeAssistantError("Ambient Display resource collision; no resource was overwritten.")
    # Existing matching resources are borrowed, not owned; never delete them.
    dashboard = AmbientDashboard(hass, settings)
    resource_id = None if matches else (await resources.async_create_item(
        {"res_type": "module", "url": RESOURCE_URL}
    ))["id"]
    try:
        frontend.async_register_built_in_panel(
            hass, "lovelace", sidebar_title="Ambient Display", sidebar_icon=ICON,
            frontend_url_path=DASHBOARD_PATH, config={"mode": MODE_YAML},
        )
        data.dashboards[DASHBOARD_PATH] = dashboard
    except Exception:
        if resource_id is not None:
            await resources.async_delete_item(resource_id)
        raise
    return dashboard, resource_id

async def unregister_dashboard(hass, dashboard, resource_id):
    """Remove only the objects owned by this integration."""
    data = hass.data[LOVELACE_DATA]
    if data.dashboards.get(DASHBOARD_PATH) is dashboard:
        data.dashboards.pop(DASHBOARD_PATH)
        frontend.async_remove_panel(hass, DASHBOARD_PATH, warn_if_unknown=False)
    resources = data.resources
    if resource_id is not None and isinstance(resources, ResourceStorageCollection):
        await resources.async_get_info()
        if any(item.get("id") == resource_id and item.get("url") == RESOURCE_URL
               and item.get("type") == "module" for item in resources.async_items()):
            await resources.async_delete_item(resource_id)

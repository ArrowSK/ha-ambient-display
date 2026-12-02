"""Ambient Display integration lifecycle."""
import logging

from homeassistant.const import Platform
from homeassistant.exceptions import ConfigEntryError
from homeassistant.core import HomeAssistant
from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN
from .environment import use_modelled
from .air_quality import unique_id
from .session import SessionManager

from .dashboard import register_dashboard, register_static, unregister_dashboard

_LOGGER = logging.getLogger(__name__)
PLATFORMS = [Platform.BUTTON, Platform.SENSOR, Platform.SWITCH]

async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    await register_static(hass)
    return True

async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    settings = dict(entry.options or entry.data)
    if use_modelled(settings):
        registered = er.async_get(hass).async_get_or_create(
            "sensor", DOMAIN, unique_id(entry),
            config_entry=entry, suggested_object_id="ambient_display_modelled_aqi",
        )
        settings["modelled_entity"] = registered.entity_id
    try:
        dashboard = await register_dashboard(hass, settings)
        entry.runtime_data = {"dashboard": dashboard, "sessions": SessionManager(hass, entry, settings)}
    except Exception as err:
        raise ConfigEntryError(f"Unable to register Ambient Display preview: {err}") from err
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        entry.runtime_data["sessions"].start()
    except Exception:
        await entry.runtime_data["sessions"].close()
        await unregister_dashboard(hass, *entry.runtime_data["dashboard"])
        raise
    entry.async_on_unload(entry.add_update_listener(_reload))
    return True

async def _reload(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)

async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    await entry.runtime_data["sessions"].close()
    await unregister_dashboard(hass, *entry.runtime_data["dashboard"])
    return True

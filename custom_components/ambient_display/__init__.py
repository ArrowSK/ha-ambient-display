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
from .messages import enabled_profiles, message_uid, register_actions, unregister_actions

from .dashboard import register_dashboard, register_static, unregister_dashboard
from .management import management_entities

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
    settings["message_entities"] = {}
    for uid, profile in enabled_profiles(settings).items():
        registered = er.async_get(hass).async_get_or_create(
            "sensor", DOMAIN, message_uid(entry,uid), config_entry=entry,
            suggested_object_id="ambient_display_message_" + message_uid(entry,uid).split("_")[-2],
        )
        settings["message_entities"][uid] = registered.entity_id
    try:
        manager = SessionManager(hass, entry, settings)
        settings["management"] = management_entities(hass, entry, settings)
        dashboard = await register_dashboard(hass, settings)
        entry.runtime_data = {"dashboard": dashboard, "sessions": manager, "messages": {}, "message_actions": False}
    except Exception as err:
        raise ConfigEntryError(f"Unable to register Ambient Display preview: {err}") from err
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        entry.runtime_data["sessions"].start()
        if settings["message_entities"]:
            register_actions(hass,entry.runtime_data["messages"])
            entry.runtime_data["message_actions"] = True
    except Exception:
        # One cleanup failure must not prevent the remaining owned resources being released.
        try:
            await entry.runtime_data["sessions"].close()
        finally:
            try:
                if entry.runtime_data["message_actions"]:
                    unregister_actions(hass)
                await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
            finally:
                await unregister_dashboard(hass, *entry.runtime_data["dashboard"])
        raise
    entry.async_on_unload(entry.add_update_listener(_reload))
    return True

async def _reload(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)

async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    # Fail closed before platform unload, including a failed unload.
    await entry.runtime_data["sessions"].close()
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    if entry.runtime_data["message_actions"]:
        unregister_actions(hass)
    await unregister_dashboard(hass, *entry.runtime_data["dashboard"])
    return True

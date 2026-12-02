"""Optional per-profile transient message entities and admin-only actions."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256

import voluptuous as vol
from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.service import async_register_admin_service

from .const import CONF_DISPLAYS, CONF_PROFILES, DOMAIN
from .discovery import displays

SHOW = "show_message"
CLEAR = "clear_message"
LEVELS = ("info", "warning", "urgent")
TARGET = "display"
SHOW_SCHEMA = vol.Schema({
    vol.Required(TARGET): cv.entity_id,
    vol.Required("message"): vol.All(cv.string, vol.Length(min=1,max=160)),
    vol.Optional("level",default="info"): vol.In(LEVELS),
    vol.Optional("duration",default=30): vol.All(vol.Coerce(int),vol.Range(min=5,max=300)),
})
CLEAR_SCHEMA = vol.Schema({vol.Required(TARGET):cv.entity_id})

def enabled_profiles(settings):
    profiles = settings.get(CONF_PROFILES,{})
    return {uid:profiles[uid] for uid in settings.get(CONF_DISPLAYS,[])
            if uid in profiles and profiles[uid].get("enable_messages") is True}

def message_uid(entry, uid):
    return entry.entry_id + "_" + sha256(uid.encode()).hexdigest()[:24] + "_message"

class MessageSensor(SensorEntity):
    """One bounded message per opted-in display, no restore and no polling."""
    _attr_should_poll = False
    _attr_icon = "mdi:message-text-outline"
    _attr_native_value = "idle"
    _unrecorded_attributes = frozenset({"message","expires_at","level"})

    def __init__(self, entry, uid, profile, entities):
        self._attr_unique_id = message_uid(entry,uid)
        self._attr_name = "Ambient Display Message — " + str(profile.get("title","Display"))
        self.uid = uid
        self.entities = entities
        self._payload = {}
        self._cancel = None
        self._generation = 0

    @property
    def extra_state_attributes(self):
        return dict(self._payload)

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.entities[self.uid] = self

    async def async_will_remove_from_hass(self):
        self.entities.pop(self.uid,None)
        self._reset()
        await super().async_will_remove_from_hass()

    @callback
    def _reset(self):
        self._generation += 1
        if self._cancel:
            self._cancel()
            self._cancel = None
        self._payload = {}
        self._attr_native_value = "idle"

    @callback
    def clear(self):
        self._reset()
        self.async_write_ha_state()

    @callback
    def show(self, message, level, duration):
        self._reset()
        self._payload = {
            "message":message, "level":level,
            "expires_at":(datetime.now(timezone.utc)+timedelta(seconds=duration)).isoformat(),
        }
        self._attr_native_value = "active"
        generation = self._generation
        @callback
        def expire(_now):
            if generation == self._generation:
                self._cancel = None
                self.clear()
        self._cancel = async_call_later(self.hass,duration,expire)
        self.async_write_ha_state()

def resolve(hass, entities, target):
    """Require one explicitly opted-in, loaded selected display."""
    matches = [uid for uid,(entity_id,_) in displays(hass).items()
               if entity_id == target and uid in entities]
    if len(matches) != 1:
        raise HomeAssistantError("Select a configured display with messages enabled and available.")
    return entities[matches[0]]

def register_actions(hass, entities):
    """No generic service forwarding, no receiver wake or Cast dispatch."""
    async def show(call):
        message = call.data["message"].strip()
        if not message:
            raise HomeAssistantError("Message must not be blank.")
        resolve(hass,entities,call.data[TARGET]).show(message,call.data["level"],call.data["duration"])

    async def clear(call):
        resolve(hass,entities,call.data[TARGET]).clear()

    if hass.services.has_service(DOMAIN,SHOW) or hass.services.has_service(DOMAIN,CLEAR):
        raise HomeAssistantError("Ambient Display action name collision; no existing action was overwritten.")
    async_register_admin_service(hass,DOMAIN,SHOW,show,SHOW_SCHEMA)
    try:
        async_register_admin_service(hass,DOMAIN,CLEAR,clear,CLEAR_SCHEMA)
    except Exception:
        hass.services.async_remove(DOMAIN,SHOW)
        raise

def unregister_actions(hass):
    for action in (SHOW,CLEAR):
        hass.services.async_remove(DOMAIN,action)

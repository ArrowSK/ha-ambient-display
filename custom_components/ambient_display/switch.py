"""Per-display automatic casting control; state restored after HA restart."""
from homeassistant.components.switch import SwitchEntity
from homeassistant.helpers.restore_state import RestoreEntity

from .discovery import displays
from .management import master_uid

async def async_setup_entry(hass, entry, async_add_entities):
    manager = entry.runtime_data["sessions"]
    targets = displays(hass)
    async_add_entities([
        AutoDisplay(manager, uid, targets.get(uid, ("",uid))[1])
        for uid in manager.sessions
    ] + [AllAutoDisplay(manager, entry)])

class AutoDisplay(SwitchEntity, RestoreEntity):
    _attr_icon = "mdi:cast-connected"
    _attr_should_poll = False

    def __init__(self, manager, uid, label):
        self.manager = manager
        self.session = manager.sessions[uid]
        self._attr_unique_id = f"{uid}_auto"
        self._attr_name = f"Ambient Display Auto — {label.split(' — ')[0]}"

    @property
    def is_on(self):
        return self.session.enabled

    @property
    def available(self):
        return self.manager.allowed

    @property
    def extra_state_attributes(self):
        return {"session_status": self.session.status}

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        previous = await self.async_get_last_state()
        self.session.notify = self.async_write_ha_state
        enabled = self.manager.allowed and (previous is None or previous.state == "on")
        self.manager.set_enabled(self.session.uid, enabled)

    async def async_will_remove_from_hass(self):
        self.session.notify = None
        self.manager.cancel(self.session)
        self.session.enabled = False
        if self.manager.master_notify:
            self.manager.master_notify()
        await super().async_will_remove_from_hass()

    async def async_turn_on(self, **kwargs):
        self.manager.set_enabled(self.session.uid, True)

    async def async_turn_off(self, **kwargs):
        self.manager.set_enabled(self.session.uid, False)

class AllAutoDisplay(SwitchEntity):
    """Aggregate switch: on if any display is enabled; off pauses all."""
    _attr_name = "Ambient Display Automatic Casting"
    _attr_icon = "mdi:cast-connected"
    _attr_should_poll = False

    def __init__(self, manager, entry):
        self.manager = manager
        self._attr_unique_id = master_uid(entry)

    @property
    def is_on(self):
        return any(session.enabled for session in self.manager.sessions.values())

    @property
    def available(self):
        return self.manager.allowed

    @property
    def extra_state_attributes(self):
        return {"enabled_displays": sum(session.enabled for session in self.manager.sessions.values()),
                "selected_displays": len(self.manager.sessions)}

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.manager.master_notify = self.async_write_ha_state

    async def async_will_remove_from_hass(self):
        self.manager.master_notify = None
        await super().async_will_remove_from_hass()

    async def async_turn_on(self, **kwargs):
        self.manager.set_all_enabled(True)

    async def async_turn_off(self, **kwargs):
        self.manager.set_all_enabled(False)

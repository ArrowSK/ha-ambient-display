"""Manual Cast start through shared per-device dispatch guard."""
from homeassistant.components.button import ButtonEntity
from .const import CONF_DISPLAYS, ICON
from .discovery import displays

async def async_setup_entry(hass, entry, async_add_entities):
    settings = entry.options or entry.data
    targets = displays(hass)
    async_add_entities([
        StartDisplay(uid, targets.get(uid, ("", uid))[1], entry.runtime_data["sessions"]) for uid in settings[CONF_DISPLAYS]
    ])

class StartDisplay(ButtonEntity):
    _attr_icon = ICON

    def __init__(self, uid, label, manager):
        self._manager = manager
        self._uid = uid
        self._attr_unique_id = f"{uid}_start"
        self._attr_name = f"Ambient Display Start — {label.split(' — ')[0]}"

    async def async_press(self):
        await self._manager.manual_start(self._uid, self._context)

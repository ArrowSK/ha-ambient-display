"""Manual, explicitly requested Cast start; no background retries."""
from homeassistant.components.button import ButtonEntity
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.network import NoURLAvailableError, get_url

from .const import CONF_DISPLAYS, DASHBOARD_PATH, ICON, VIEW_PATH
from .discovery import displays
from .policy import can_start

async def async_setup_entry(hass, entry, async_add_entities):
    settings = entry.options or entry.data
    targets = displays(hass)
    async_add_entities([
        StartDisplay(uid, targets.get(uid, ("", uid))[1]) for uid in settings[CONF_DISPLAYS]
    ])

class StartDisplay(ButtonEntity):
    _attr_icon = ICON

    def __init__(self, uid, label):
        self._uid = uid
        self._attr_unique_id = f"{uid}_start"
        self._attr_name = f"Ambient Display Start — {label.split(' — ')[0]}"

    async def async_press(self):
        # Resolve again to survive an entity rename. Never look up by IP.
        target = displays(self.hass).get(self._uid)
        if target is None:
            raise HomeAssistantError("Selected Cast display is no longer available.")
        entity_id = target[0]
        if not self.hass.services.has_service("cast", "show_lovelace_view"):
            raise HomeAssistantError("Native Google Cast action is unavailable.")
        try:
            get_url(self.hass, require_ssl=True, prefer_external=True)
        except NoURLAvailableError as err:
            raise HomeAssistantError("Native Cast requires a reachable HTTPS Home Assistant URL.") from err
        state = self.hass.states.get(entity_id)
        if state is None or not can_start(state.state, state.attributes.get("app_id")):
            raise HomeAssistantError("Display is not idle or another app is active. No cast was started.")
        # Native Cast is an admin action; propagate original caller context.
        await self.hass.services.async_call(
            "cast", "show_lovelace_view",
            {"entity_id": entity_id, "dashboard_path": DASHBOARD_PATH, "view_path": VIEW_PATH},
            blocking=True, context=self._context,
        )

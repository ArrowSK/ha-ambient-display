"""UI setup; selection stores Cast UUIDs."""
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers import selector

from .const import CONF_DISPLAYS, CONF_ILLUMINANCE, CONF_WEATHER, DOMAIN
from .discovery import displays

def form(hass, current=None):
    """Build selectors with optional shared environment sources."""
    current = current or {}
    options = [
        {"value": uid, "label": label}
        for uid, (_, label) in sorted(displays(hass).items(), key=lambda pair: pair[1][1].lower())
    ]
    chosen = [uid for uid in current.get(CONF_DISPLAYS, []) if uid in {o["value"] for o in options}]
    schema = {
        vol.Required(CONF_DISPLAYS, default=chosen): selector.SelectSelector(
            selector.SelectSelectorConfig(options=options, multiple=True, mode=selector.SelectSelectorMode.LIST)
        )
    }
    for key, cfg in (
        (CONF_WEATHER, selector.EntitySelectorConfig(domain="weather")),
        (CONF_ILLUMINANCE, selector.EntitySelectorConfig(domain="sensor", device_class="illuminance")),
    ):
        marker = vol.Optional(key, description={"suggested_value": current[key]}) if current.get(key) else vol.Optional(key)
        schema[marker] = selector.EntitySelector(cfg)
    return vol.Schema(schema)

def valid(hass, data):
    return bool(data.get(CONF_DISPLAYS)) and set(data[CONF_DISPLAYS]).issubset(displays(hass))

class AmbientDisplayConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="already_configured")
        if not displays(self.hass):
            return self.async_abort(reason="no_displays")
        errors = {}
        if user_input is not None:
            if valid(self.hass, user_input):
                return self.async_create_entry(title="Ambient Display", data=user_input)
            errors["base"] = "invalid_displays"
        return self.async_show_form(step_id="user", data_schema=form(self.hass, user_input), errors=errors)

    @staticmethod
    def async_get_options_flow(config_entry):
        return AmbientDisplayOptionsFlow()

class AmbientDisplayOptionsFlow(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        if not displays(self.hass):
            return self.async_abort(reason="no_displays")
        errors = {}
        if user_input is not None:
            if valid(self.hass, user_input):
                # Full replacement, so clearing an optional entity actually clears it.
                return self.async_create_entry(title="", data=user_input)
            errors["base"] = "invalid_displays"
        current = user_input if user_input is not None else (self.config_entry.options or self.config_entry.data)
        return self.async_show_form(step_id="init", data_schema=form(self.hass, current), errors=errors)

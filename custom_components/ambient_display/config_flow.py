"""UI setup; selection stores Cast UUIDs."""
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers import selector

from .const import (
    CONF_AUTO_CAST, CONF_ALLOW_WAKE, CONF_INHIBIT, CONF_PRESENCE,
    CONF_SCHEDULE_START, CONF_SCHEDULE_END,
    CONF_ANIMATION_QUALITY, CONF_AQI, CONF_AQI_SCALE, CONF_DISPLAYS, CONF_ILLUMINANCE,
    CONF_MODELLED_AQI, CONF_MOON, CONF_MOON_AZIMUTH, CONF_MOON_ELEVATION,
    CONF_PM10, CONF_PM25, CONF_SUN, CONF_WEATHER, DOMAIN,
)
from .environment import suggestions
from .discovery import displays

def form(hass, current=None):
    """Build selectors with optional shared environment sources."""
    fresh = current is None
    current = current or {}
    recommended = suggestions(hass.states.async_all()) if fresh and hass is not None else {}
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
        (CONF_AQI, selector.EntitySelectorConfig(domain="sensor")),
        (CONF_PM25, selector.EntitySelectorConfig(domain="sensor")),
        (CONF_PM10, selector.EntitySelectorConfig(domain="sensor")),
        (CONF_SUN, selector.EntitySelectorConfig(domain="sun")),
        (CONF_MOON, selector.EntitySelectorConfig(domain="sensor")),
        (CONF_MOON_ELEVATION, selector.EntitySelectorConfig(domain="sensor")),
        (CONF_MOON_AZIMUTH, selector.EntitySelectorConfig(domain="sensor")),
    ):
        suggested = current.get(key) or recommended.get(key)
        marker = vol.Optional(key, description={"suggested_value": suggested}) if suggested else vol.Optional(key)
        schema[marker] = selector.EntitySelector(cfg)
    schema[vol.Required(CONF_AQI_SCALE, default=current.get(CONF_AQI_SCALE, "unknown"))] = selector.SelectSelector(
        selector.SelectSelectorConfig(options=[
            {"value": "unknown", "label": "Unknown / source-specific (no category)"},
            {"value": "us", "label": "US EPA AQI"},
            {"value": "european", "label": "European AQI (Open-Meteo scale)"},
            {"value": "universal", "label": "Universal AQI (source-specific)"},
        ])
    )
    schema[vol.Required(CONF_MODELLED_AQI, default=current.get(CONF_MODELLED_AQI, False))] = selector.BooleanSelector()
    schema[vol.Required(CONF_ANIMATION_QUALITY, default=current.get(CONF_ANIMATION_QUALITY, "auto"))] = selector.SelectSelector(
        selector.SelectSelectorConfig(options=[
            {"value": "auto", "label": "Automatic (adaptive, up to 30 FPS)"},
            {"value": "low", "label": "Low (up to 15 FPS)"},
            {"value": "static", "label": "Static (no animation)"},
        ])
    )
    schema[vol.Required(CONF_AUTO_CAST, default=current.get(CONF_AUTO_CAST, False))] = selector.BooleanSelector()
    schema[vol.Required(CONF_ALLOW_WAKE, default=current.get(CONF_ALLOW_WAKE, False))] = selector.BooleanSelector()
    for key in (CONF_SCHEDULE_START, CONF_SCHEDULE_END):
        schema[vol.Required(key, default=current.get(key, "00:00:00"))] = selector.TimeSelector()
    if current.get(CONF_PRESENCE):
        marker = vol.Optional(CONF_PRESENCE, description={"suggested_value": current[CONF_PRESENCE]})
    else:
        marker = vol.Optional(CONF_PRESENCE)
    schema[marker] = selector.EntitySelector(selector.EntitySelectorConfig(domain="binary_sensor"))
    schema[vol.Optional(CONF_INHIBIT, default=current.get(CONF_INHIBIT, []))] = selector.EntitySelector(
        selector.EntitySelectorConfig(domain=["binary_sensor", "media_player", "timer", "input_boolean", "switch"], multiple=True))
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

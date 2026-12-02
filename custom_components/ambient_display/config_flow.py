"""UI setup; selection stores Cast UUIDs."""
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers import selector

from .const import (
    CONF_PROFILES, CONTROL_DOMAINS, MAX_CONTROLS,
    CONF_AUTO_CAST, CONF_ALLOW_WAKE, CONF_INHIBIT, CONF_PRESENCE,
    CONF_SCHEDULE_START, CONF_SCHEDULE_END,
    CONF_ANIMATION_QUALITY, CONF_AQI, CONF_AQI_SCALE, CONF_DISPLAYS, CONF_ILLUMINANCE,
    CONF_MODELLED_AQI, CONF_MOON, CONF_MOON_AZIMUTH, CONF_MOON_ELEVATION,
    CONF_PM10, CONF_PM25, CONF_SUN, CONF_WEATHER, DOMAIN,
)
from .environment import suggestions
from .discovery import displays
from .profiles import DEFAULTS, valid_profile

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

def profile_form(hass, current):
    current = {**DEFAULTS, **current}
    schema = {}
    choices = {
        "clock_format": [("24h","24-hour"),("12h","12-hour")],
        "clock_style": [("classic","Classic"),("bold","Bold"),("compact","Compact")],
        "layout": [("center","Centered"),("left","Left aligned"),("right","Right aligned")],
        "animation_quality": [("inherit","Shared default"),("auto","Automatic"),("low","Low"),("static","Static")],
        "controls_corner": [("left","Top left"),("right","Top right")],
    }
    for key, values in choices.items():
        schema[vol.Required(key,default=current[key])] = selector.SelectSelector(
            selector.SelectSelectorConfig(options=[{"value":v,"label":label} for v,label in values]))
    for key in ("show_date","show_weather","show_environment","show_astronomy","inherit_lux","enable_controls","enable_messages"):
        schema[vol.Required(key,default=current[key])] = selector.BooleanSelector()
    for key,low,high in (("min_darkness",0,100),("max_darkness",0,100),("full_lux",1,10000)):
        schema[vol.Required(key,default=current[key])] = selector.NumberSelector(
            selector.NumberSelectorConfig(min=low,max=high,step=1,mode=selector.NumberSelectorMode.BOX))
    for key,config in (
        ("weather",selector.EntitySelectorConfig(domain="weather")),
        ("illuminance",selector.EntitySelectorConfig(domain="sensor",device_class="illuminance")),
    ):
        marker=vol.Optional(key,description={"suggested_value":current[key]}) if current.get(key) else vol.Optional(key)
        schema[marker]=selector.EntitySelector(config)
    schema[vol.Optional("controls",default=current.get("controls",[]))]=selector.EntitySelector(
        selector.EntitySelectorConfig(domain=list(CONTROL_DOMAINS),multiple=True))
    for key, domains in (("widgets", ["sensor","binary_sensor"]), ("warning_entities", ["binary_sensor"])):
        schema[vol.Optional(key,default=current.get(key,[]))]=selector.EntitySelector(
            selector.EntitySelectorConfig(domain=domains,multiple=True))
    return vol.Schema(schema)


class ProfileWizard:
    """Shared UI flow for new and existing config entries, with atomic save."""
    def _begin_profiles(self, data, previous):
        self._profile_data = dict(data)
        self._previous_profiles = previous.get(CONF_PROFILES,{})
        self._profile_data[CONF_PROFILES] = {}
        self._profile_queue = list(data[CONF_DISPLAYS])

    async def async_step_profile(self, user_input=None):
        uid = self._profile_queue[0]
        errors = {}
        if user_input is not None:
            if valid_profile(user_input):
                label = displays(self.hass).get(uid, ("", "Display"))[1].split(" — ")[0]
                self._profile_data[CONF_PROFILES][uid] = {**user_input,"title":label[:80]}
                self._profile_queue.pop(0)
                if not self._profile_queue:
                    return self._finish_profiles()
                uid = self._profile_queue[0]
                user_input = None
            else:
                errors["base"]="invalid_profile"
        label = displays(self.hass).get(uid, ("", "Display"))[1]
        current = user_input if user_input is not None else self._previous_profiles.get(uid,{})
        return self.async_show_form(step_id="profile",data_schema=profile_form(self.hass,current),
            errors=errors,description_placeholders={"display":label})


class AmbientDisplayConfigFlow(ProfileWizard, config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="already_configured")
        if not displays(self.hass):
            return self.async_abort(reason="no_displays")
        errors = {}
        if user_input is not None:
            if valid(self.hass, user_input):
                self._begin_profiles(user_input,{})
                return await self.async_step_profile()
            errors["base"] = "invalid_displays"
        return self.async_show_form(step_id="user", data_schema=form(self.hass, user_input), errors=errors)

    def _finish_profiles(self):
        return self.async_create_entry(title="Ambient Display",data=self._profile_data)

    @staticmethod
    def async_get_options_flow(config_entry):
        return AmbientDisplayOptionsFlow()

class AmbientDisplayOptionsFlow(ProfileWizard, config_entries.OptionsFlow):
    def _finish_profiles(self):
        return self.async_create_entry(title="",data=self._profile_data)

    async def async_step_init(self, user_input=None):
        if not displays(self.hass):
            return self.async_abort(reason="no_displays")
        errors = {}
        if user_input is not None:
            if valid(self.hass, user_input):
                self._begin_profiles(user_input,self.config_entry.options or self.config_entry.data)
                return await self.async_step_profile()
            errors["base"] = "invalid_displays"
        current = user_input if user_input is not None else (self.config_entry.options or self.config_entry.data)
        return self.async_show_form(step_id="init", data_schema=form(self.hass, current), errors=errors)

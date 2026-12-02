"""Native source discovery, performed only when configuring the integration."""
from .const import (
    CONF_AQI, CONF_ILLUMINANCE, CONF_MOON, CONF_PM10, CONF_PM25,
    CONF_SUN, CONF_WEATHER,
)

def candidates(states):
    """Return possible sources; never choose between multiple candidates."""
    result = {key: [] for key in (CONF_WEATHER, CONF_ILLUMINANCE, CONF_AQI,
                                  CONF_PM25, CONF_PM10, CONF_SUN, CONF_MOON)}
    for state in states:
        domain = state.entity_id.split(".", 1)[0]
        attrs = state.attributes
        device_class = attrs.get("device_class")
        if domain == "weather":
            result[CONF_WEATHER].append(state.entity_id)
        elif domain == "sun":
            result[CONF_SUN].append(state.entity_id)
        elif domain == "sensor":
            for key, cls in ((CONF_ILLUMINANCE, "illuminance"), (CONF_AQI, "aqi"),
                             (CONF_PM25, "pm25"), (CONF_PM10, "pm10")):
                if device_class == cls:
                    result[key].append(state.entity_id)
            raw = attrs.get("options")
            options = {value for value in raw if isinstance(value, str)} if isinstance(raw, (list, tuple, set, frozenset)) else set()
            if {"new_moon", "full_moon"}.issubset(options):
                result[CONF_MOON].append(state.entity_id)
    return {key: sorted(set(values)) for key, values in result.items()}

def suggestions(states):
    """Only unambiguous candidates are suggested, not silently selected."""
    return {key: values[0] for key, values in candidates(states).items() if len(values) == 1}

def use_modelled(settings):
    """Native AQI always wins, even if temporarily unavailable."""
    return settings.get("modelled_aqi") is True and not settings.get(CONF_AQI)

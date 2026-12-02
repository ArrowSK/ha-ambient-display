"""Ambient Display constants."""
DOMAIN = "ambient_display"
CONF_DISPLAYS = "displays"
CONF_WEATHER = "weather"
CONF_ILLUMINANCE = "illuminance"
DASHBOARD_PATH = "ambient-display"
VIEW_PATH = "clock"
RESOURCE_URL = "/ambient_display/clock.js"
ICON = "mdi:weather-cloudy-clock"

CONF_AQI = "aqi"
CONF_AQI_SCALE = "aqi_scale"
CONF_PM25 = "pm25"
CONF_PM10 = "pm10"
CONF_SUN = "sun"
CONF_MOON = "moon"
CONF_MOON_ELEVATION = "moon_elevation"
CONF_MOON_AZIMUTH = "moon_azimuth"
ENVIRONMENT_KEYS = (
    CONF_WEATHER, CONF_ILLUMINANCE, CONF_AQI, CONF_PM25, CONF_PM10,
    CONF_SUN, CONF_MOON, CONF_MOON_ELEVATION, CONF_MOON_AZIMUTH,
)
CONF_MODELLED_AQI = "modelled_aqi"
MODELLED_SOURCE = "Open-Meteo / CAMS (modelled)"

CONF_ANIMATION_QUALITY = "animation_quality"

CONF_AUTO_CAST = "auto_cast"
CONF_SCHEDULE_START = "schedule_start"
CONF_SCHEDULE_END = "schedule_end"
CONF_PRESENCE = "presence"
CONF_INHIBIT = "inhibit_entities"
CONF_ALLOW_WAKE = "allow_wake"
IDLE_DELAY = 20
RETRY_DELAYS = (60, 120, 240, 480, 900)

CONF_PROFILES = "profiles"
MAX_CONTROLS = 4
CONTROL_DOMAINS = ("light", "fan", "switch", "input_boolean")

# Safety interlock: receiver ownership and intentional exit not established.
AUTO_CAST_AVAILABLE = False

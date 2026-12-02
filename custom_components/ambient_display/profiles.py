"""Stable per-display view paths and presentation configuration."""
from hashlib import sha256
import math
import re
from .const import CONF_PROFILES, CONTROL_DOMAINS, MAX_CONTROLS, VIEW_PATH

DEFAULTS = {
    "clock_format": "24h", "clock_style": "classic", "layout": "center",
    "show_date": True, "show_weather": True, "show_environment": True,
    "show_astronomy": True, "min_darkness": 3, "max_darkness": 100,
    "full_lux": 500, "controls": [], "controls_corner": "left",
    "enable_controls": False, "inherit_lux": True, "animation_quality": "inherit",
}
PRESENTATION_KEYS = tuple(key for key in DEFAULTS if key != "inherit_lux")
ENTITY_PATTERN = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")

def control_entities(values):
    """Deduplicate, cap and restrict to explicit binary-action entity domains."""
    if not isinstance(values, (list, tuple)):
        return []
    return list(dict.fromkeys(value for value in values if isinstance(value,str)
        and ENTITY_PATTERN.fullmatch(value) and value.split(".")[0] in CONTROL_DOMAINS))[:MAX_CONTROLS]

def view_path(settings, uid):
    """Legacy entries keep the original view until their profiles are configured."""
    if uid not in settings.get(CONF_PROFILES, {}):
        return VIEW_PATH
    return "display-" + sha256(uid.encode("utf-8")).hexdigest()[:24]

def valid_profile(profile):
    try:
        low, high, lux = (float(profile.get(key, DEFAULTS[key])) for key in ("min_darkness","max_darkness","full_lux"))
    except (ValueError,TypeError):
        return False
    if not all(math.isfinite(v) for v in (low,high,lux)) or not (0 <= low <= high <= 100 and 1 <= lux <= 10000):
        return False
    controls = profile.get("controls",[])
    return isinstance(controls,list) and len(controls)<=MAX_CONTROLS and controls==control_entities(controls)

def display_card(shared, profile):
    """Copy shared sources and overlay only permitted presentation fields."""
    card = dict(shared)
    for key in PRESENTATION_KEYS:
        if key in profile:
            card[key] = profile[key]
    if profile.get("animation_quality","inherit")=="inherit":
        if "animation_quality" in shared:
            card["animation_quality"]=shared["animation_quality"]
        else:
            card.pop("animation_quality",None)
    if profile.get("weather"):
        card["weather"]=profile["weather"]
    if profile.get("illuminance"):
        card["illuminance"]=profile["illuminance"]
    elif not profile.get("inherit_lux",True):
        card.pop("illuminance",None)
    card["controls"]=control_entities(profile.get("controls")) if profile.get("enable_controls") is True else []
    return card

"""Stable per-display view paths and presentation configuration."""
from hashlib import sha256
import math
import re
from .const import CONF_PROFILES, CONTROL_DOMAINS, MAX_CONTROLS, VIEW_PATH

DEFAULTS = {
    "language": "auto", "display_size": "auto",
    "font_family": "system", "font_color": "white",
    "clock_format": "24h", "clock_style": "classic", "layout": "center",
    "show_date": True, "show_weather": True, "show_environment": True,
    "show_astronomy": True, "min_darkness": 3, "max_darkness": 100,
    "full_lux": 500, "controls": [], "controls_corner": "left",
    "widgets": [], "warning_entities": [], "enable_messages": False,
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

def read_entities(values, domains, limit):
    if not isinstance(values, (list, tuple)):
        return []
    return list(dict.fromkeys(value for value in values if isinstance(value,str)
        and ENTITY_PATTERN.fullmatch(value) and value.split(".")[0] in domains))[:limit]

def view_path(settings, uid):
    """Legacy entries keep the original view until their profiles are configured."""
    if uid not in settings.get(CONF_PROFILES, {}):
        return VIEW_PATH
    return "display-" + sha256(uid.encode("utf-8")).hexdigest()[:24]

FONT_FAMILIES = ["system","humanist","serif","mono"]
FONT_COLORS = ["white","ivory","ice","mint","lavender","amber"]

def valid_profile(profile):
    if profile.get("display_size","auto") not in ("auto","compact","standard","expanded"):
        return False
    if profile.get("font_family","system") not in FONT_FAMILIES or profile.get("font_color","white") not in FONT_COLORS:
        return False
    try:
        low, high, lux = (float(profile.get(key, DEFAULTS[key])) for key in ("min_darkness","max_darkness","full_lux"))
    except (ValueError,TypeError):
        return False
    if not all(math.isfinite(v) for v in (low,high,lux)) or not (0 <= low <= high <= 100 and 1 <= lux <= 10000):
        return False
    controls = profile.get("controls",[])
    if not isinstance(controls,list) or len(controls)>MAX_CONTROLS or controls!=control_entities(controls):
        return False
    for key, domains, limit in (("widgets", ("sensor","binary_sensor"), 6),
                                ("warning_entities", ("binary_sensor",), 3)):
        values = profile.get(key, [])
        if not isinstance(values,list) or values != read_entities(values,domains,limit):
            return False
    return True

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
    card["widgets"]=read_entities(profile.get("widgets"),("sensor","binary_sensor"),6)
    card["warning_entities"]=read_entities(profile.get("warning_entities"),("binary_sensor",),3)
    return card

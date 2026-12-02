"""Pure parser and request parameters for the opt-in modelled provider."""
from datetime import datetime, timezone
import math

FIELDS = ("european_aqi", "pm2_5", "pm10")
URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

def unique_id(entry):
    return f"{entry.entry_id}_modelled_aqi"

def parameters(latitude, longitude):
    return {
        "latitude": round(float(latitude), 2),
        "longitude": round(float(longitude), 2),
        "current": ",".join(FIELDS),
        "timezone": "GMT",
        "timeformat": "iso8601",
    }

def number(value):
    if isinstance(value, bool) or not isinstance(value, (float, int)):
        return None
    return value if math.isfinite(value) and value >= 0 else None

def parse(payload, now=None):
    """Reject malformed/expired model data and unknown particulate units."""
    now = now or datetime.now(timezone.utc)
    if not isinstance(payload, dict) or payload.get("error"):
        raise ValueError("Invalid model response")
    current = payload.get("current")
    units = payload.get("current_units")
    if not isinstance(current, dict) or not isinstance(units, dict):
        raise ValueError("Missing current model values")
    try:
        timestamp = datetime.fromisoformat(current["time"])
        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)
        age = (now - timestamp).total_seconds()
    except (KeyError, TypeError, ValueError) as err:
        raise ValueError("Invalid model time") from err
    if not -900 <= age <= 7200:
        raise ValueError("Model data not current")
    aqi = number(current.get("european_aqi"))
    if aqi is None or units.get("european_aqi") not in ("EAQI", "European AQI"):
        raise ValueError("Missing European AQI or unexpected scale")
    result = {"aqi": aqi, "observed_at": timestamp.isoformat()}
    for key in ("pm2_5", "pm10"):
        unit = str(units.get(key, "")).replace("μ", "µ")
        result[key] = number(current.get(key)) if unit == "µg/m³" else None
    return result

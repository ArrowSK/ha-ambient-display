"""Resolve native Cast devices by stable registry identity, not IP."""
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er

def displays(hass: HomeAssistant) -> dict[str, tuple[str, str]]:
    """Return Cast unique ID -> (entity ID, display label)."""
    entities = er.async_get(hass)
    devices = dr.async_get(hass)
    result = {}
    for item in entities.entities.values():
        if item.platform != "cast" or item.domain != "media_player" or item.disabled_by:
            continue
        device = devices.async_get(item.device_id) if item.device_id else None
        state = hass.states.get(item.entity_id)
        device_class = (
            (state.attributes.get("device_class") if state else None)
            or item.device_class or item.original_device_class
        )
        model = (device.model or "") if device else ""
        if device_class == "speaker" or any(
            term in model.lower() for term in ("speaker", "nest mini", "home mini", "cast group", "chromecast audio")
        ):
            continue
        name = (device.name_by_user or device.name) if device else None
        name = name or item.name or item.original_name or item.entity_id
        result[item.unique_id] = (item.entity_id, f"{name} — {model or 'Google Cast'} ({item.entity_id})")
    return result

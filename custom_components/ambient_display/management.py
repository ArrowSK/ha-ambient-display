"""Native management entities, separate from the receiver's clock views."""
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify
from .const import CONF_DISPLAYS, DOMAIN
from .discovery import displays

def master_uid(entry):
    return entry.entry_id + "_all_auto"

def management_entities(hass, entry, settings):
    registry = er.async_get(hass)
    targets = displays(hass)
    def register(domain, uid, name):
        return registry.async_get_or_create(
            domain, DOMAIN, uid, config_entry=entry,
            suggested_object_id=slugify(name),
        ).entity_id
    master = register("switch", master_uid(entry), "Ambient Display Automatic Casting")
    rows = []
    for uid in settings.get(CONF_DISPLAYS, []):
        name = targets.get(uid, ("", uid))[1].split(" — ")[0]
        rows.append({
            "name": name,
            "auto": register("switch", f"{uid}_auto", f"Ambient Display Auto {name}"),
            "start": register("button", f"{uid}_start", f"Ambient Display Start {name}"),
        })
    return {"master": master, "rows": rows}

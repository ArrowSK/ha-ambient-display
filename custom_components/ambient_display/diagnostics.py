"""Privacy-minimal, aggregate-only diagnostics for Home Assistant."""
from collections import Counter
from .const import AUTO_CAST_AVAILABLE, CONF_PROFILES, CONF_DISPLAYS
from .environment import use_modelled
from .messages import enabled_profiles

KNOWN_STATUS = frozenset({"paused","outside_schedule","no_presence","inhibited","unavailable",
                          "ha_cast_active","busy_or_off","eligible","retry_exhausted","waiting",
                          "retry_backoff","requesting"})

async def async_get_config_entry_diagnostics(hass, entry):
    """No entry IDs, addresses, entity names, state values, text or config dump."""
    settings = entry.options or entry.data
    runtime = entry.runtime_data or {}
    manager = runtime.get("sessions")
    sessions = list(manager.sessions.values()) if manager else []
    profiles = settings.get(CONF_PROFILES,{})
    return {
        "configured_displays": len(settings.get(CONF_DISPLAYS,[])),
        "configured_profiles": len(profiles),
        "modelled_aqi_enabled": use_modelled(settings),
        "automatic_cast_enabled": AUTO_CAST_AVAILABLE and settings.get("auto_cast") is True,
        "automatic_cast_available": AUTO_CAST_AVAILABLE,
        "message_profiles": len(enabled_profiles(settings)),
        "touch_profiles": sum(p.get("enable_controls") is True for p in profiles.values()),
        "session_status_counts": dict(Counter(s.status if s.status in KNOWN_STATUS else "other" for s in sessions)),
        "pending_cast_timers": sum(s.cancel_timer is not None for s in sessions),
        "active_cast_tasks": sum(s.task is not None and not s.task.done() for s in sessions),
        "loaded_message_entities": len(runtime.get("messages",{})),
        "dashboard_registered": runtime.get("dashboard") is not None,
    }

"""Pure conservative Cast policy, independent of HA imports."""
BACKDROP_APP_ID = "E8C28D3C"

def can_start(state: str, app_id: str | None) -> bool:
    """Never deliberately replace a reported active or unknown app."""
    return state in ("idle", "off") and app_id in (None, "", BACKDROP_APP_ID)

def background_intensity(lux: float) -> float:
    """Reference curve for the frontend; graphical brightness only."""
    import math
    return 0.03 + 0.97 * min(1.0, math.log1p(max(0.0, lux)) / math.log1p(500))

def can_auto_start(state: str, app_id: str | None, allow_wake: bool = False) -> bool:
    """Off without a known backdrop may be a powered-off television."""
    if not can_start(state, app_id):
        return False
    return state == "idle" or app_id == BACKDROP_APP_ID or allow_wake

def schedule_open(now, start, end):
    """Time window in HA local time; equal endpoints mean all day."""
    from datetime import time
    try:
        start = time.fromisoformat(start)
        end = time.fromisoformat(end)
    except (ValueError, TypeError):
        return False
    if start == end:
        return True
    if start < end:
        return start <= now < end
    return now >= start or now < end

def blockers_clear(states):
    """Explicitly configured inhibitors fail closed on unknown values."""
    return all(state in ("off", "idle", "standby") for state in states)

def retry_delay(attempts, delays):
    """After last permitted attempt, wait for a new eligibility cycle."""
    return delays[attempts - 1] if 0 < attempts <= len(delays) else None

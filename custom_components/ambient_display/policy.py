"""Pure conservative Cast policy, independent of HA imports."""
BACKDROP_APP_ID = "E8C28D3C"

def can_start(state: str, app_id: str | None) -> bool:
    """Never deliberately replace a reported active or unknown app."""
    return state in ("idle", "off") and app_id in (None, "", BACKDROP_APP_ID)

def background_intensity(lux: float) -> float:
    """Reference curve for the frontend; graphical brightness only."""
    import math
    return 0.03 + 0.97 * min(1.0, math.log1p(max(0.0, lux)) / math.log1p(500))

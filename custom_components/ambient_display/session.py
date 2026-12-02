"""Event-driven automatic Cast recovery, with conservative ownership rules."""
import asyncio
import logging
from dataclasses import dataclass

from homeassistant.const import CAST_APP_ID_HOMEASSISTANT_LOVELACE, EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later, async_track_state_change_event, async_track_time_change
from homeassistant.helpers.network import NoURLAvailableError, get_url
from homeassistant.util import dt as dt_util

from .const import (
    AUTO_CAST_AVAILABLE, CONF_AUTO_CAST, CONF_ALLOW_WAKE, CONF_DISPLAYS, CONF_INHIBIT, CONF_PRESENCE,
    CONF_SCHEDULE_START, CONF_SCHEDULE_END, DASHBOARD_PATH, IDLE_DELAY, RETRY_DELAYS, VIEW_PATH,
)
from .discovery import displays
from .profiles import view_path
from .policy import blockers_clear, can_auto_start, can_start, schedule_open, retry_delay

_LOGGER = logging.getLogger(__name__)

@dataclass
class Session:
    uid: str
    enabled: bool = False
    status: str = "paused"
    attempts: int = 0
    cancel_timer: object = None
    task: object = None
    notify: object = None
    signature: object = None
    generation: int = 0
    last_request: float | None = None

class SessionManager:
    """One manager per integration entry; no periodic device scan."""
    def __init__(self, hass, entry, settings):
        self.hass = hass
        self.entry = entry
        self.settings = settings
        self.sessions = {uid: Session(uid) for uid in settings[CONF_DISPLAYS]}
        self.targets = {}
        self.unsub = []
        self.state_unsub = None
        self.closed = False
        self.ready = False
        self.start_unsub = None
        self.master_notify = None
        self.locks = {uid: asyncio.Lock() for uid in self.sessions}

    @property
    def allowed(self):
        return AUTO_CAST_AVAILABLE and not self.closed and self.settings.get(CONF_AUTO_CAST, False) is True

    @callback
    def start(self):
        self.rebind()
        if not self.allowed:
            self.ready = True
            return
        self.unsub.append(self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self.registry_changed))
        if self.allowed:
            # At most two schedule-boundary callbacks per day (not a polling loop).
            endpoints = set((self.settings.get(CONF_SCHEDULE_START, "00:00:00"),
                            self.settings.get(CONF_SCHEDULE_END, "00:00:00")))
            for raw in endpoints if len(endpoints) > 1 else ():
                from datetime import time
                at = time.fromisoformat(raw)
                self.unsub.append(async_track_time_change(self.hass, self.schedule_changed,
                    hour=at.hour, minute=at.minute, second=at.second))
        if self.hass.is_running:
            self.started(None)
        else:
            self.start_unsub = self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, self.started)

    @callback
    def started(self, _event):
        self.start_unsub = None
        if self.closed:
            return
        self.ready = True
        self.evaluate_all()

    @callback
    def registry_changed(self, event):
        data = event.data
        # React only to relevant media-player registry changes, not all HA entities.
        if str(data.get("entity_id", "")).startswith("media_player.") or str(data.get("old_entity_id", "")).startswith("media_player."):
            self.rebind()

    @callback
    def rebind(self):
        if self.closed:
            return
        found = displays(self.hass)
        self.targets = {uid: found[uid][0] for uid in self.sessions if uid in found}
        if self.state_unsub:
            self.state_unsub()
        ids = set(self.targets.values()) | set(self.settings.get(CONF_INHIBIT, []))
        if self.settings.get(CONF_PRESENCE):
            ids.add(self.settings[CONF_PRESENCE])
        self.state_unsub = async_track_state_change_event(self.hass, ids, self.state_changed) if ids and self.allowed else None
        self.evaluate_all()

    @callback
    def state_changed(self, _event):
        self.evaluate_all()

    @callback
    def schedule_changed(self, _now):
        self.evaluate_all()

    def state(self, uid):
        entity = self.targets.get(uid)
        return self.hass.states.get(entity) if entity else None

    def inhibitors_clear(self):
        def read(entity):
            state = self.hass.states.get(entity)
            return state.state if state else None
        return blockers_clear(read(entity) for entity in self.settings.get(CONF_INHIBIT, []))

    def eligibility(self, session):
        if self.closed or not self.ready or not self.allowed or not session.enabled:
            return "paused", None
        if not schedule_open(dt_util.now().time(), self.settings.get(CONF_SCHEDULE_START,"00:00:00"),
                             self.settings.get(CONF_SCHEDULE_END,"00:00:00")):
            return "outside_schedule", None
        presence = self.settings.get(CONF_PRESENCE)
        if presence:
            state = self.hass.states.get(presence)
            if state is None or state.state != "on":
                return "no_presence", None
        if not self.inhibitors_clear():
            return "inhibited", None
        state = self.state(session.uid)
        if state is None or state.state in ("unknown","unavailable"):
            return "unavailable", None
        app = state.attributes.get("app_id")
        if app == CAST_APP_ID_HOMEASSISTANT_LOVELACE:
            # Native Cast does not expose the active view. Never claim ownership
            # or overwrite a different HA dashboard.
            return "ha_cast_active", None
        if not can_auto_start(state.state, app, self.settings.get(CONF_ALLOW_WAKE,False)):
            return "busy_or_off", None
        return "eligible", (state.entity_id, state.state, app)

    @callback
    def update_status(self, session, status):
        if session.status != status:
            session.status = status
            if session.notify:
                session.notify()

    @callback
    def cancel(self, session):
        session.generation += 1
        if session.cancel_timer:
            session.cancel_timer()
            session.cancel_timer = None

    @callback
    def set_enabled(self, uid, enabled):
        session = self.sessions[uid]
        if enabled and not self.allowed:
            raise HomeAssistantError("Automatic casting is disabled in this safety release.")
        session.enabled = enabled
        self.cancel(session)
        session.signature = None
        session.attempts = 0
        self.evaluate(session)
        if session.notify:
            session.notify()
        if self.master_notify:
            self.master_notify()

    @callback
    def set_all_enabled(self, enabled):
        if enabled and not self.allowed:
            raise HomeAssistantError("Automatic casting is disabled in this safety release.")
        for uid in self.sessions:
            self.set_enabled(uid, enabled)

    @callback
    def evaluate_all(self):
        for session in self.sessions.values():
            self.evaluate(session)

    @callback
    def evaluate(self, session):
        status, signature = self.eligibility(session)
        if status != "eligible":
            if session.signature is not None or session.cancel_timer:
                self.cancel(session)
            session.signature = None
            session.attempts = 0
            self.update_status(session, status)
            return
        if signature != session.signature:
            self.cancel(session)
            session.signature = signature
            session.attempts = 0
        if session.cancel_timer or session.task:
            return
        if session.attempts > len(RETRY_DELAYS):
            self.update_status(session,"retry_exhausted")
            return
        self.schedule(session, IDLE_DELAY if session.attempts == 0 else retry_delay(session.attempts,RETRY_DELAYS))

    @callback
    def schedule(self, session, delay):
        if delay is None:
            self.update_status(session,"retry_exhausted")
            return
        generation = session.generation
        self.update_status(session,"waiting" if session.attempts == 0 else "retry_backoff")
        @callback
        def fire(_now):
            if self.closed or not self.allowed or generation != session.generation:
                return
            session.cancel_timer = None
            session.task = self.entry.async_create_background_task(
                self.hass, self.attempt(session,generation), "Ambient Display automatic cast")
        session.cancel_timer = async_call_later(self.hass,delay,fire)

    async def dispatch(self, uid, *, automatic=False, context=None, generation=None):
        """Share a per-device lock and recheck state immediately before dispatch."""
        async with self.locks[uid]:
            if self.closed:
                raise HomeAssistantError("Ambient Display is unloading.")
            if automatic:
                session = self.sessions[uid]
                if generation != session.generation or self.eligibility(session)[0] != "eligible":
                    return False
            else:
                # Preserve manual start resolution even if registry renamed.
                found = displays(self.hass).get(uid)
                if found is None:
                    raise HomeAssistantError("Selected Cast display is no longer available.")
                self.targets[uid] = found[0]
                if not self.inhibitors_clear():
                    raise HomeAssistantError("Configured Cast inhibitor is active or unavailable.")
            session = self.sessions[uid]
            now = self.hass.loop.time()
            if session.last_request is not None and now - session.last_request < IDLE_DELAY:
                if automatic:
                    return False
                raise HomeAssistantError("A Cast request was just sent; wait for the display to respond.")
            if not self.hass.services.has_service("cast","show_lovelace_view"):
                raise HomeAssistantError("Native Google Cast action is unavailable.")
            try:
                get_url(self.hass,require_ssl=True,prefer_external=True)
            except NoURLAvailableError as err:
                raise HomeAssistantError("Native Cast requires a reachable HTTPS Home Assistant URL.") from err
            state = self.state(uid)
            if state is None or not can_start(state.state,state.attributes.get("app_id")):
                if automatic:
                    return False
                raise HomeAssistantError("Display is not idle or another app is active. No cast was started.")
            session.last_request = now
            await self.hass.services.async_call(
                "cast","show_lovelace_view",
                {"entity_id":state.entity_id,"dashboard_path":DASHBOARD_PATH,"view_path":view_path(self.settings,uid)},
                blocking=True,context=context,
            )
            return True

    async def attempt(self, session, generation):
        try:
            if generation != session.generation or self.eligibility(session)[0] != "eligible":
                return
            session.attempts += 1
            self.update_status(session,"requesting")
            try:
                await self.dispatch(session.uid,automatic=True,generation=generation)
            except (HomeAssistantError, OSError):
                _LOGGER.debug("Automatic Cast request failed; bounded backoff applies")
        finally:
            session.task = None
            if not self.closed:
                self.evaluate(session)

    async def manual_start(self, uid, context):
        session = self.sessions[uid]
        self.cancel(session)
        try:
            await self.dispatch(uid,context=context)
        finally:
            # Avoid a duplicate automatic launch immediately after a manual press.
            if self.eligibility(session)[0] == "eligible":
                session.attempts = max(1,session.attempts)
            self.evaluate(session)

    async def close(self):
        self.closed = True
        self.ready = False
        for session in self.sessions.values():
            session.enabled = False
        self.master_notify = None
        if self.start_unsub:
            self.start_unsub()
            self.start_unsub = None
        if self.state_unsub:
            self.state_unsub()
            self.state_unsub = None
        for unsub in self.unsub:
            unsub()
        self.unsub.clear()
        tasks = []
        for session in self.sessions.values():
            self.cancel(session)
            if session.task:
                session.task.cancel()
                tasks.append(session.task)
        if tasks:
            await asyncio.gather(*tasks,return_exceptions=True)
        for session in self.sessions.values():
            session.task = None
            session.notify = None

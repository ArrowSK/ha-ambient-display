"""Controlled Home Assistant API tests; no actual Cast calls."""
import unittest
from unittest.mock import AsyncMock, Mock, patch
from types import SimpleNamespace
from custom_components.ambient_display.session import SessionManager
from custom_components.ambient_display.const import RETRY_DELAYS
from homeassistant.const import CAST_APP_ID_HOMEASSISTANT_LOVELACE

class SessionTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        p=patch("custom_components.ambient_display.session.AUTO_CAST_AVAILABLE",True)
        p.start()
        self.addCleanup(p.stop)

    def make_manager(self, **settings):
        states = {"media_player.display": SimpleNamespace(entity_id="media_player.display",state="idle",attributes={})}
        hass = SimpleNamespace(loop=SimpleNamespace(time=lambda:100.0),states=SimpleNamespace(get=states.get),
            services=SimpleNamespace(has_service=lambda *a:True,async_call=AsyncMock()))
        entry = SimpleNamespace(async_create_background_task=Mock())
        manager = SessionManager(hass,entry,{"displays":["uid"],"auto_cast":True,**settings})
        manager.targets={"uid":"media_player.display"}
        manager.ready=True
        session=manager.sessions["uid"]
        session.enabled=True
        return manager,session,states

    async def test_native_ha_cast_is_never_replaced(self):
        m,s,states=self.make_manager()
        states["media_player.display"].state="playing"
        states["media_player.display"].attributes["app_id"]=CAST_APP_ID_HOMEASSISTANT_LOVELACE
        self.assertEqual(m.eligibility(s)[0],"ha_cast_active")
        self.assertFalse(await m.dispatch("uid",automatic=True,generation=s.generation))
        m.hass.services.async_call.assert_not_called()

    async def test_inhibitor_presence_and_unknown_off(self):
        m,s,states=self.make_manager(presence="binary_sensor.room",inhibit_entities=["timer.test"])
        self.assertEqual(m.eligibility(s)[0],"no_presence")
        states["binary_sensor.room"]=SimpleNamespace(state="on")
        self.assertEqual(m.eligibility(s)[0],"inhibited")
        states["timer.test"]=SimpleNamespace(state="idle")
        self.assertEqual(m.eligibility(s)[0],"eligible")
        states["media_player.display"].state="off"
        self.assertEqual(m.eligibility(s)[0],"busy_or_off")

    async def test_event_dwell_cancel_and_retry_exhaustion(self):
        m,s,states=self.make_manager()
        with patch("custom_components.ambient_display.session.async_call_later") as later:
            later.side_effect=lambda *a:Mock()
            m.evaluate(s)
            self.assertEqual(later.call_args.args[1],20)
            old_cancel=s.cancel_timer
            m.evaluate(s)
            self.assertEqual(later.call_count,1)
            states["media_player.display"].state="playing"
            m.evaluate(s)
            old_cancel.assert_called_once()
            self.assertEqual(s.status,"busy_or_off")
            states["media_player.display"].state="idle"
            m.evaluate(s)
            self.assertEqual(s.status,"waiting")
            m.cancel(s)
            s.attempts=len(RETRY_DELAYS)+1
            m.evaluate(s)
            self.assertEqual(s.status,"retry_exhausted")
            self.assertIsNone(s.cancel_timer)
            await m.close()

    async def test_recheck_before_dispatch_and_context(self):
        m,s,states=self.make_manager()
        with patch("custom_components.ambient_display.session.get_url",return_value="https://example.invalid"), \
             patch("custom_components.ambient_display.session.displays",return_value={"uid":("media_player.display","Display")}):
            self.assertTrue(await m.dispatch("uid",automatic=True,generation=s.generation))
            self.assertEqual(m.hass.services.async_call.call_args.args[2]["entity_id"],"media_player.display")
            context=object()
            with self.assertRaises(Exception):
                await m.dispatch("uid",context=context)
            s.last_request=None
            self.assertTrue(await m.dispatch("uid",context=context))
            self.assertIs(m.hass.services.async_call.call_args.kwargs["context"],context)
            m.cancel(s)
            self.assertFalse(await m.dispatch("uid",automatic=True,generation=s.generation-1))
            self.assertEqual(m.hass.services.async_call.call_count,2)

    async def test_pause_invalidates_pending_timer(self):
        m,s,states=self.make_manager()
        with patch("custom_components.ambient_display.session.async_call_later",return_value=Mock()) as later:
            m.evaluate(s)
            fire=later.call_args.args[2]
            m.set_enabled("uid",False)
            fire(None)
            m.entry.async_create_background_task.assert_not_called()
            self.assertEqual(s.status,"paused")

    async def test_auto_opt_in_required(self):
        m,s,_=self.make_manager(auto_cast=False)
        self.assertEqual(m.eligibility(s)[0],"paused")
        with self.assertRaises(Exception):
            m.set_enabled("uid",True)

    async def test_cancelled_callback_does_not_clear_new_timer(self):
        m,s,states=self.make_manager()
        with patch("custom_components.ambient_display.session.async_call_later",side_effect=lambda *a:Mock()) as later:
            m.evaluate(s)
            obsolete=later.call_args.args[2]
            states["media_player.display"].state="playing"
            m.evaluate(s)
            states["media_player.display"].state="idle"
            m.evaluate(s)
            current=s.cancel_timer
            obsolete(None)
            self.assertIs(s.cancel_timer,current)
            m.entry.async_create_background_task.assert_not_called()
            await m.close()
            current.assert_called_once()

    async def test_master_pause_all_cancels_pending_without_stopping_media(self):
        from custom_components.ambient_display.session import Session
        from custom_components.ambient_display.switch import AllAutoDisplay
        m,s,states=self.make_manager()
        m.sessions["second"]=Session("second",enabled=True)
        master=AllAutoDisplay(m,SimpleNamespace(entry_id="test"))
        with patch("custom_components.ambient_display.session.async_call_later",return_value=Mock()):
            m.evaluate(s)
            cancel=s.cancel_timer
            self.assertTrue(master.is_on)
            await master.async_turn_off()
            cancel.assert_called_once()
            self.assertFalse(master.is_on)
            self.assertTrue(all(not item.enabled for item in m.sessions.values()))
            m.hass.services.async_call.assert_not_called()
            await master.async_turn_on()
            self.assertTrue(all(item.enabled for item in m.sessions.values()))
            await m.close()

    async def test_safety_release_blocks_old_opt_in_and_pending_callback(self):
        m,s,states=self.make_manager()
        with patch("custom_components.ambient_display.session.async_call_later",return_value=Mock()) as later:
            m.evaluate(s)
            fire=later.call_args.args[2]
            with patch("custom_components.ambient_display.session.AUTO_CAST_AVAILABLE",False):
                self.assertFalse(m.allowed)
                fire(None)
                m.entry.async_create_background_task.assert_not_called()
                self.assertFalse(await m.dispatch("uid",automatic=True,generation=s.generation))
                with self.assertRaises(Exception):
                    m.set_all_enabled(True)
                m.hass.services.async_call.assert_not_called()
                await m.close()
                self.assertFalse(s.enabled)
                self.assertIsNone(s.cancel_timer)
                fire(None)
                m.entry.async_create_background_task.assert_not_called()

    async def test_unload_closes_before_queued_manual_dispatch(self):
        import asyncio
        m,s,states=self.make_manager()
        async with m.locks["uid"]:
            queued=asyncio.create_task(m.dispatch("uid"))
            await asyncio.sleep(0)
            await m.close()
        with self.assertRaises(Exception):
            await queued
        m.hass.services.async_call.assert_not_called()

    async def test_shutdown_cancels_running_automatic_task(self):
        import asyncio
        m,s,states=self.make_manager()
        entered=asyncio.Event()
        async def pending():
            entered.set()
            await asyncio.Future()
        s.task=asyncio.create_task(pending())
        task=s.task
        await entered.wait()
        await m.close()
        self.assertTrue(task.cancelled())
        self.assertIsNone(s.task)
        self.assertIsNone(s.cancel_timer)
        self.assertFalse(s.enabled)

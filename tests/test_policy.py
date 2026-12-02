undefined
    def test_auto_guard(self):
        self.assertTrue(policy.can_auto_start("off",policy.BACKDROP_APP_ID))
        self.assertFalse(policy.can_auto_start("off",None))
        self.assertTrue(policy.can_auto_start("off",None,True))
        self.assertTrue(policy.can_auto_start("idle",None))
        self.assertFalse(policy.can_auto_start("idle","OTHER"))
        self.assertFalse(policy.can_auto_start("playing",None,True))
    def test_schedule(self):
        from datetime import time
        self.assertTrue(policy.schedule_open(time(12),"00:00:00","00:00:00"))
        self.assertTrue(policy.schedule_open(time(23),"22:00:00","06:00:00"))
        self.assertTrue(policy.schedule_open(time(5),"22:00:00","06:00:00"))
        self.assertFalse(policy.schedule_open(time(6),"22:00:00","06:00:00"))
        self.assertFalse(policy.schedule_open(time(12),"22:00:00","06:00:00"))
        self.assertTrue(policy.schedule_open(time(8),"08:00:00","17:00:00"))
        self.assertFalse(policy.schedule_open(time(17),"08:00:00","17:00:00"))
        self.assertFalse(policy.schedule_open(time(12),"invalid","17:00:00"))
    def test_inhibitors_and_bounded_retry(self):
        self.assertTrue(policy.blockers_clear([]))
        self.assertTrue(policy.blockers_clear(["off","idle","standby"]))
        for state in ("playing","on","active","unknown","unavailable",None):
            self.assertFalse(policy.blockers_clear([state]))
        self.assertEqual(policy.retry_delay(1,(60,120)),60)
        self.assertEqual(policy.retry_delay(2,(60,120)),120)
        self.assertIsNone(policy.retry_delay(3,(60,120)))

import unittest
from datetime import datetime, timedelta
from types import SimpleNamespace

from services.alarm_event_service import AlarmEventService


class FakeAlarmRepository:
    def __init__(self, alarm):
        self.alarm = alarm

    def find_by_id(self, alarm_id):
        return self.alarm if self.alarm.id == alarm_id else None

    def find_due_by_user_id(self, user_id, window_seconds):
        return self.alarm if self.alarm.user_id == user_id else None


class FakeAlarmEventRepository:
    def __init__(self):
        self.created_with = None

    def get_or_create_daily_event(
        self,
        alarm_id,
        user_id,
        alarm_sound_id,
        ring_seconds,
    ):
        self.created_with = (alarm_id, user_id, alarm_sound_id, ring_seconds)
        now = datetime.now()
        return SimpleNamespace(
            id=1,
            alarm_id=alarm_id,
            user_id=user_id,
            alarm_sound_id=alarm_sound_id,
            triggered_at=now,
            status="triggered",
            snooze_count=0,
            monster_hp=10,
            max_monster_hp=10,
            failed_attempts=0,
            wake_again_at=None,
            completed_at=None,
            ring_started_at=now,
            ring_deadline_at=now + timedelta(seconds=ring_seconds),
            trigger_date=now.date(),
        )


class AlarmEventSoundSnapshotTest(unittest.TestCase):
    def setUp(self):
        alarm = SimpleNamespace(
            id=1,
            user_id=2,
            alarm_sound_id=7,
            is_active=True,
        )
        self.event_repository = FakeAlarmEventRepository()
        self.service = AlarmEventService(
            FakeAlarmRepository(alarm),
            self.event_repository,
        )
        self.alarm = alarm

    def test_manual_trigger_copies_alarm_sound_to_event(self):
        result = self.service.trigger_alarm(self.alarm.id, self.alarm.user_id)

        self.assertTrue(result["success"])
        self.assertEqual(self.event_repository.created_with, (1, 2, 7, 45))
        self.assertEqual(result["alarm_event"]["alarm_sound_id"], 7)

    def test_due_trigger_copies_alarm_sound_to_event(self):
        result = self.service.trigger_due_alarm(self.alarm.user_id)

        self.assertTrue(result["success"])
        self.assertEqual(self.event_repository.created_with, (1, 2, 7, 45))
        self.assertEqual(result["alarm_event"]["alarm_sound_id"], 7)


if __name__ == "__main__":
    unittest.main()

import unittest
from datetime import datetime, timedelta
from types import SimpleNamespace

from services.alarm_event_service import AlarmEventService
from services.game_service import GameService


class FakeAlarmEventRepository:
    def __init__(self, event):
        self.event = event
        self.last_timeout = None
        self.last_game_result = None

    def find_by_id_for_update(self, alarm_event_id):
        return self.event if self.event.id == alarm_event_id else None

    def record_timeout(
        self,
        alarm_event_id,
        user_id,
        snooze_count,
        next_status,
        snooze_minutes,
    ):
        self.last_timeout = (snooze_count, next_status, snooze_minutes)
        self.event.snooze_count = snooze_count
        self.event.status = next_status
        return self.event

    def update_game_result(
        self,
        alarm_event_id,
        monster_hp,
        failed_attempts,
        next_status,
        ring_seconds,
    ):
        self.last_game_result = (
            monster_hp,
            failed_attempts,
            next_status,
            ring_seconds,
        )
        self.event.monster_hp = monster_hp
        self.event.failed_attempts = failed_attempts
        self.event.status = next_status
        return self.event


def create_event(**overrides):
    values = {
        "id": 1,
        "alarm_id": 1,
        "user_id": 1,
        "status": "triggered",
        "snooze_count": 0,
        "monster_hp": 10,
        "max_monster_hp": 10,
        "failed_attempts": 0,
        "triggered_at": datetime.now(),
        "wake_again_at": None,
        "completed_at": None,
        "ring_started_at": datetime.now(),
        "ring_deadline_at": datetime.now() - timedelta(seconds=1),
        "trigger_date": datetime.now().date(),
    }
    values.update(overrides)
    return SimpleNamespace(**values)


class AlarmEventRulesTest(unittest.TestCase):
    def test_first_timeout_snoozes(self):
        repository = FakeAlarmEventRepository(create_event())
        service = AlarmEventService(None, repository)

        result = service.timeout(1, 1)

        self.assertTrue(result["success"])
        self.assertEqual(repository.last_timeout[:2], (1, "snoozed"))

    def test_second_timeout_fails(self):
        repository = FakeAlarmEventRepository(create_event(snooze_count=1))
        service = AlarmEventService(None, repository)

        result = service.timeout(1, 1)

        self.assertTrue(result["success"])
        self.assertEqual(repository.last_timeout[:2], (2, "failed"))

    def test_game_success_with_remaining_hp_stays_in_game(self):
        repository = FakeAlarmEventRepository(create_event(status="in_game"))
        service = GameService(repository, None, None, None, None)

        service._apply_game_result(repository.event, damage=5, is_success=True)

        self.assertEqual(repository.last_game_result[:3], (5, 0, "in_game"))
        self.assertEqual(repository.last_game_result[3], 45)

    def test_game_success_with_zero_hp_completes(self):
        repository = FakeAlarmEventRepository(create_event(status="in_game", monster_hp=5))
        service = GameService(repository, None, None, None, None)

        service._apply_game_result(repository.event, damage=5, is_success=True)

        self.assertEqual(repository.last_game_result[:3], (0, 0, "completed"))

    def test_second_game_failure_fails_event(self):
        repository = FakeAlarmEventRepository(
            create_event(status="in_game", failed_attempts=1)
        )
        service = GameService(repository, None, None, None, None)

        service._apply_game_result(repository.event, damage=0, is_success=False)

        self.assertEqual(repository.last_game_result[:3], (10, 2, "failed"))


if __name__ == "__main__":
    unittest.main()

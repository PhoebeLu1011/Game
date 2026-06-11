import unittest
from datetime import time
from types import SimpleNamespace

from services.alarm_sound_access_policy import AlarmSoundAccessPolicy
from services.alarm_service import AlarmService


class FakeAlarmRepository:
    def __init__(self):
        self.created_data = None

    def deactivate_all_by_user_id(self, user_id):
        return None

    def create(self, data):
        self.created_data = data
        return SimpleNamespace(
            id=1,
            user_id=data["user_id"],
            alarm_sound_id=data["alarm_sound_id"],
            alarm_time=time.fromisoformat(data["alarm_time"]),
            label=data["label"],
            is_active=data["is_active"],
            created_at=None,
        )


class FakeAlarmSoundRepository:
    def __init__(self):
        self.default = SimpleNamespace(id=1, unlock_level=1, is_active=True)
        self.locked = SimpleNamespace(id=2, unlock_level=4, is_active=True)

    def find_default(self):
        return self.default

    def find_by_id(self, alarm_sound_id):
        return self.locked if alarm_sound_id == self.locked.id else self.default


class FakeUserProfileRepository:
    def find_by_user_id(self, user_id):
        return SimpleNamespace(level=2)


class AlarmServiceTest(unittest.TestCase):
    def setUp(self):
        self.alarm_repository = FakeAlarmRepository()
        self.service = AlarmService(
            self.alarm_repository,
            AlarmSoundAccessPolicy(
                FakeAlarmSoundRepository(),
                FakeUserProfileRepository(),
            ),
        )

    def test_create_uses_default_sound_when_not_selected(self):
        result = self.service.create_alarm(1, {"alarm_time": "07:30"})

        self.assertTrue(result["success"])
        self.assertEqual(self.alarm_repository.created_data["alarm_sound_id"], 1)

    def test_create_rejects_locked_sound(self):
        result = self.service.create_alarm(
            1,
            {"alarm_time": "07:30", "alarm_sound_id": 2},
        )

        self.assertFalse(result["success"])
        self.assertEqual(result["error_code"], "forbidden")


if __name__ == "__main__":
    unittest.main()

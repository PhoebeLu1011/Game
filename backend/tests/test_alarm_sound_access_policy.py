import unittest
from types import SimpleNamespace

from services.alarm_sound_access_policy import AlarmSoundAccessPolicy


class FakeAlarmSoundRepository:
    def __init__(self, sounds):
        self.sounds = sounds

    def find_by_id(self, alarm_sound_id):
        return next((sound for sound in self.sounds if sound.id == alarm_sound_id), None)

    def find_default(self):
        return self.sounds[0] if self.sounds else None


class FakeUserProfileRepository:
    def __init__(self, profile):
        self.profile = profile

    def find_by_user_id(self, user_id):
        return self.profile


def create_sound(sound_id, unlock_level, is_active=True):
    return SimpleNamespace(
        id=sound_id,
        unlock_level=unlock_level,
        is_active=is_active,
    )


class AlarmSoundAccessPolicyTest(unittest.TestCase):
    def create_policy(self, sounds, level=2):
        return AlarmSoundAccessPolicy(
            FakeAlarmSoundRepository(sounds),
            FakeUserProfileRepository(SimpleNamespace(level=level)),
        )

    def test_resolves_default_accessible_sound(self):
        policy = self.create_policy([create_sound(1, 1)])

        result = policy.resolve_accessible_sound(None, 1, use_default=True)

        self.assertTrue(result["success"])
        self.assertEqual(result["alarm_sound"].id, 1)

    def test_rejects_inactive_sound(self):
        policy = self.create_policy([create_sound(1, 1, is_active=False)])

        result = policy.resolve_accessible_sound(1, 1)

        self.assertFalse(result["success"])
        self.assertEqual(result["error_code"], "not_found")

    def test_rejects_locked_sound(self):
        policy = self.create_policy([create_sound(1, 4)])

        result = policy.resolve_accessible_sound(1, 1)

        self.assertFalse(result["success"])
        self.assertEqual(result["error_code"], "forbidden")


if __name__ == "__main__":
    unittest.main()

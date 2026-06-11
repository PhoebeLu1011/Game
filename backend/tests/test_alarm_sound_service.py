import unittest
from types import SimpleNamespace

from services.alarm_sound_access_policy import AlarmSoundAccessPolicy
from services.alarm_sound_service import AlarmSoundService


class FakeAlarmSoundRepository:
    def __init__(self, sounds):
        self.sounds = sounds

    def find_all_active(self):
        return [sound for sound in self.sounds if sound.is_active]

    def find_by_id(self, alarm_sound_id):
        return next(
            (sound for sound in self.sounds if sound.id == alarm_sound_id),
            None,
        )

    def find_default(self):
        return self.sounds[0] if self.sounds else None


class FakeUserProfileRepository:
    def __init__(self, level):
        self.profile = SimpleNamespace(level=level)

    def find_by_user_id(self, user_id):
        return self.profile


def create_sound(sound_id, unlock_level):
    return SimpleNamespace(
        id=sound_id,
        name=f"Sound {sound_id}",
        file_name=f"level-{sound_id:02}.mp3",
        unlock_level=unlock_level,
        is_active=True,
    )


class AlarmSoundServiceTest(unittest.TestCase):
    def setUp(self):
        sounds = [create_sound(1, 1), create_sound(2, 4)]
        sound_repository = FakeAlarmSoundRepository(sounds)
        profile_repository = FakeUserProfileRepository(level=2)
        self.service = AlarmSoundService(
            sound_repository,
            AlarmSoundAccessPolicy(sound_repository, profile_repository),
        )

    def test_list_marks_sounds_by_user_level(self):
        result = self.service.list_sounds(1)

        self.assertTrue(result["alarm_sounds"][0]["is_unlocked"])
        self.assertFalse(result["alarm_sounds"][1]["is_unlocked"])

    def test_locked_audio_is_forbidden(self):
        result = self.service.get_unlocked_sound_file(2, 1)

        self.assertFalse(result["success"])
        self.assertEqual(result["error_code"], "forbidden")


if __name__ == "__main__":
    unittest.main()

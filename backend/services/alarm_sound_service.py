from serializers import serialize_alarm_sound
from utils.service_results import ErrorCode, failure


class AlarmSoundService:
    def __init__(self, alarm_sound_repository, user_profile_repository):
        self.alarm_sound_repository = alarm_sound_repository
        self.user_profile_repository = user_profile_repository

    def list_sounds(self, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)
        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        return {
            "success": True,
            "alarm_sounds": [
                serialize_alarm_sound(sound, profile.level)
                for sound in self.alarm_sound_repository.find_all_active()
            ],
        }

    def get_unlocked_sound_file(self, alarm_sound_id, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)
        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        sound = self.alarm_sound_repository.find_by_id(alarm_sound_id)
        if sound is None or not sound.is_active:
            return failure(ErrorCode.NOT_FOUND, "Alarm sound not found")
        if sound.unlock_level > profile.level:
            return failure(ErrorCode.FORBIDDEN, "Alarm sound is locked")

        return {
            "success": True,
            "alarm_sound": serialize_alarm_sound(sound, profile.level),
            "file_name": sound.file_name,
        }

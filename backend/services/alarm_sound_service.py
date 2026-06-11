from serializers import serialize_alarm_sound
class AlarmSoundService:
    def __init__(self, alarm_sound_repository, alarm_sound_access_policy):
        self.alarm_sound_repository = alarm_sound_repository
        self.alarm_sound_access_policy = alarm_sound_access_policy

    def list_sounds(self, user_id):
        profile_result = self.alarm_sound_access_policy.find_profile(user_id)
        if not profile_result["success"]:
            return profile_result
        profile = profile_result["profile"]

        return {
            "success": True,
            "alarm_sounds": [
                serialize_alarm_sound(sound, profile.level)
                for sound in self.alarm_sound_repository.find_all_active()
            ],
        }

    def get_unlocked_sound_file(self, alarm_sound_id, user_id):
        sound_result = self.alarm_sound_access_policy.resolve_accessible_sound(
            alarm_sound_id,
            user_id,
        )
        if not sound_result["success"]:
            return sound_result

        sound = sound_result["alarm_sound"]
        profile = sound_result["profile"]
        return {
            "success": True,
            "alarm_sound": serialize_alarm_sound(sound, profile.level),
            "file_name": sound.file_name,
        }

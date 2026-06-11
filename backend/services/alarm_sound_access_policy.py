from utils.service_results import ErrorCode, failure


class AlarmSoundAccessPolicy:
    def __init__(self, alarm_sound_repository, user_profile_repository):
        self.alarm_sound_repository = alarm_sound_repository
        self.user_profile_repository = user_profile_repository

    def find_profile(self, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)
        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")
        return {"success": True, "profile": profile}

    def resolve_accessible_sound(self, alarm_sound_id, user_id, *, use_default=False):
        profile_result = self.find_profile(user_id)
        if not profile_result["success"]:
            return profile_result

        sound = (
            self.alarm_sound_repository.find_default()
            if use_default and alarm_sound_id is None
            else self.alarm_sound_repository.find_by_id(alarm_sound_id)
        )
        if sound is None or not sound.is_active:
            return failure(ErrorCode.NOT_FOUND, "Alarm sound not found")
        if sound.unlock_level > profile_result["profile"].level:
            return failure(ErrorCode.FORBIDDEN, "Alarm sound is locked")

        return {
            "success": True,
            "alarm_sound": sound,
            "profile": profile_result["profile"],
        }

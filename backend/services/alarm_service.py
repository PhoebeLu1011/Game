from serializers import serialize_alarm
from utils.service_results import ErrorCode, failure


class AlarmService:
    def __init__(
        self,
        alarm_repository,
        alarm_sound_repository,
        user_profile_repository,
    ):
        self.alarm_repository = alarm_repository
        self.alarm_sound_repository = alarm_sound_repository
        self.user_profile_repository = user_profile_repository

    def create_alarm(self, user_id, data):
        if not data.get("alarm_time"):
            return failure(ErrorCode.VALIDATION_ERROR, "alarm_time is required")
        sound_result = self._resolve_sound(data.get("alarm_sound_id"), user_id)
        if not sound_result["success"]:
            return sound_result
        alarm_data = {
            "user_id": user_id,
            "alarm_sound_id": sound_result["alarm_sound"].id,
            "alarm_time": data.get("alarm_time"),
            "label": data.get("label"),
            "is_active": data.get("is_active", True),
        }
        if alarm_data["is_active"]:
            self.alarm_repository.deactivate_all_by_user_id(user_id)
        alarm = self.alarm_repository.create(alarm_data)
        return {"success": True, "message": "Alarm created successfully", "alarm": serialize_alarm(alarm)}

    def get_user_alarms(self, user_id):
        alarms = self.alarm_repository.find_by_user_id(user_id)
        return {"success": True, "alarms": [serialize_alarm(alarm) for alarm in alarms]}

    def get_alarm_by_id(self, alarm_id, user_id):
        alarm = self.alarm_repository.find_by_id(alarm_id)
        if alarm is None or alarm.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")
        return {"success": True, "alarm": serialize_alarm(alarm)}

    def update_alarm(self, alarm_id, user_id, data):
        existing_alarm = self.alarm_repository.find_by_id(alarm_id)
        if existing_alarm is None or existing_alarm.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")
        if not data.get("alarm_time"):
            return failure(ErrorCode.VALIDATION_ERROR, "alarm_time is required")
        sound_result = self._resolve_sound(
            data.get("alarm_sound_id", existing_alarm.alarm_sound_id),
            user_id,
        )
        if not sound_result["success"]:
            return sound_result
        alarm_data = {
            "alarm_sound_id": sound_result["alarm_sound"].id,
            "alarm_time": data.get("alarm_time"),
            "label": data.get("label"),
            "is_active": data.get("is_active", True),
        }
        if alarm_data["is_active"]:
            self.alarm_repository.deactivate_all_by_user_id(existing_alarm.user_id)
        alarm = self.alarm_repository.update(alarm_id, alarm_data)
        return {"success": True, "message": "Alarm updated successfully", "alarm": serialize_alarm(alarm)}

    def delete_alarm(self, alarm_id, user_id):
        existing_alarm = self.alarm_repository.find_by_id(alarm_id)
        if existing_alarm is None or existing_alarm.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")
        alarm = self.alarm_repository.delete(alarm_id)
        return {"success": True, "message": "Alarm deleted successfully", "alarm": serialize_alarm(alarm)}

    def activate_alarm(self, alarm_id, user_id):
        return self._set_alarm_active(alarm_id, user_id, True)

    def deactivate_alarm(self, alarm_id, user_id):
        return self._set_alarm_active(alarm_id, user_id, False)

    def _set_alarm_active(self, alarm_id, user_id, is_active):
        alarm = self.alarm_repository.find_by_id(alarm_id)
        if alarm is None or alarm.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")
        if is_active:
            self.alarm_repository.deactivate_all_by_user_id(alarm.user_id)
        alarm = self.alarm_repository.set_active(alarm_id, is_active)
        return {"success": True, "message": "Alarm status updated successfully", "alarm": serialize_alarm(alarm)}

    def _resolve_sound(self, alarm_sound_id, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)
        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        sound = (
            self.alarm_sound_repository.find_default()
            if alarm_sound_id is None
            else self.alarm_sound_repository.find_by_id(alarm_sound_id)
        )
        if sound is None or not sound.is_active:
            return failure(ErrorCode.NOT_FOUND, "Alarm sound not found")
        if sound.unlock_level > profile.level:
            return failure(ErrorCode.FORBIDDEN, "Alarm sound is locked")
        return {"success": True, "alarm_sound": sound}

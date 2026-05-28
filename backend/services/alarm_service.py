from utils.weekday_utils import are_valid_weekdays

class AlarmService:
    def __init__(self, alarm_repository):
        self.alarm_repository = alarm_repository

    def _alarm_to_dict(self, alarm):
        if alarm is None:
            return None

        return {
            "id": alarm.id,
            "user_id": alarm.user_id,
            "alarm_time": alarm.alarm_time.isoformat() if alarm.alarm_time else None,
            "label": alarm.label,
            "is_active": alarm.is_active,
            "repeat_type": alarm.repeat_type,
            "repeat_days": alarm.repeat_days,
            "alarm_date": alarm.alarm_date.isoformat() if alarm.alarm_date else None,
            "repeat_until": alarm.repeat_until.isoformat() if alarm.repeat_until else None,
            "created_at": alarm.created_at.isoformat() if alarm.created_at else None
        }

    def create_alarm(self, user_id, data):
        validation_error = self._validate_alarm_data(data)
        if validation_error:
            return {
                "success": False,
                "message": validation_error
            }

        alarm_data = {
            "user_id": user_id,
            "alarm_time": data.get("alarm_time"),
            "label": data.get("label"),
            "is_active": data.get("is_active", True),
            "repeat_type": data.get("repeat_type", "once"),
            "repeat_days": data.get("repeat_days"),
            "alarm_date": data.get("alarm_date"),
            "repeat_until": data.get("repeat_until"),
        }

        if alarm_data["is_active"]:
            self.alarm_repository.deactivate_all_by_user_id(user_id)

        alarm = self.alarm_repository.create(alarm_data)

        return {
            "success": True,
            "message": "Alarm created successfully",
            "alarm": self._alarm_to_dict(alarm)
        }

    def get_user_alarms(self, user_id):
        alarms = self.alarm_repository.find_by_user_id(user_id)

        return {
            "success": True,
            "alarms": [self._alarm_to_dict(alarm) for alarm in alarms]
        }

    def get_alarm_by_id(self, alarm_id):
        alarm = self.alarm_repository.find_by_id(alarm_id)

        if alarm is None:
            return {
                "success": False,
                "message": "Alarm not found"
            }

        return {
            "success": True,
            "alarm": self._alarm_to_dict(alarm)
        }

    def update_alarm(self, alarm_id, data):
        existing_alarm = self.alarm_repository.find_by_id(alarm_id)

        if existing_alarm is None:
            return {
                "success": False,
                "message": "Alarm not found"
            }

        validation_error = self._validate_alarm_data(data)
        if validation_error:
            return {
                "success": False,
                "message": validation_error
            }

        alarm_data = {
            "alarm_time": data.get("alarm_time"),
            "label": data.get("label"),
            "is_active": data.get("is_active", True),
            "repeat_type": data.get("repeat_type", "once"),
            "repeat_days": data.get("repeat_days"),
            "alarm_date": data.get("alarm_date"),
            "repeat_until": data.get("repeat_until"),
        }

        if alarm_data["is_active"]:
            self.alarm_repository.deactivate_all_by_user_id(existing_alarm.user_id)

        updated_alarm = self.alarm_repository.update(alarm_id, alarm_data)

        return {
            "success": True,
            "message": "Alarm updated successfully",
            "alarm": self._alarm_to_dict(updated_alarm)
        }

    def delete_alarm(self, alarm_id):
        existing_alarm = self.alarm_repository.find_by_id(alarm_id)

        if existing_alarm is None:
            return {
                "success": False,
                "message": "Alarm not found"
            }

        deleted_alarm = self.alarm_repository.delete(alarm_id)

        return {
            "success": True,
            "message": "Alarm deleted successfully",
            "alarm": self._alarm_to_dict(deleted_alarm)
        }

    def activate_alarm(self, alarm_id):
        return self._set_alarm_active(alarm_id, True)

    def deactivate_alarm(self, alarm_id):
        return self._set_alarm_active(alarm_id, False)

    def _set_alarm_active(self, alarm_id, is_active):
        existing_alarm = self.alarm_repository.find_by_id(alarm_id)

        if existing_alarm is None:
            return {
                "success": False,
                "message": "Alarm not found"
            }

        if is_active:
            self.alarm_repository.deactivate_all_by_user_id(existing_alarm.user_id)

        alarm = self.alarm_repository.set_active(alarm_id, is_active)

        return {
            "success": True,
            "message": "Alarm status updated successfully",
            "alarm": self._alarm_to_dict(alarm)
        }

    def _validate_alarm_data(self, data):
        alarm_time = data.get("alarm_time")
        repeat_type = data.get("repeat_type", "once")
        repeat_days = data.get("repeat_days")
        alarm_date = data.get("alarm_date")

        if not alarm_time:
            return "alarm_time is required"

        if repeat_type not in ["once", "daily", "weekly"]:
            return "repeat_type must be once, daily, or weekly"

        if repeat_type == "once":
            if not alarm_date:
                return "alarm_date is required when repeat_type is once"

            if repeat_days is not None:
                return "repeat_days must be null when repeat_type is once"

        elif repeat_type == "daily":
            if alarm_date is not None:
                return "alarm_date must be null when repeat_type is daily"

            if repeat_days is not None:
                return "repeat_days must be null when repeat_type is daily"

        elif repeat_type == "weekly":
            if alarm_date is not None:
                return "alarm_date must be null when repeat_type is weekly"

            if not repeat_days:
                return "repeat_days is required when repeat_type is weekly"
            
            if not are_valid_weekdays(repeat_days):
                return "repeat_days must be a list of integers from 0 to 6"
        return None

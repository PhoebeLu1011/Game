class AlarmEventService:
    def __init__(self, alarm_repository, alarm_event_repository):
        self.alarm_repository = alarm_repository
        self.alarm_event_repository = alarm_event_repository

    def _alarm_event_to_dict(self, alarm_event):
        return {
            "id": alarm_event.id,
            "alarm_id": alarm_event.alarm_id,
            "user_id": alarm_event.user_id,
            "triggered_at": alarm_event.triggered_at.isoformat() if alarm_event.triggered_at else None,
            "status": alarm_event.status,
            "snooze_count": alarm_event.snooze_count,
            "monster_hp": alarm_event.monster_hp,
            "max_monster_hp": alarm_event.max_monster_hp,
            "failed_attempts": alarm_event.failed_attempts,
            "wake_again_at": alarm_event.wake_again_at.isoformat() if alarm_event.wake_again_at else None,
            "completed_at": alarm_event.completed_at.isoformat() if alarm_event.completed_at else None
        }

    def trigger_alarm(self, alarm_id):
        alarm = self.alarm_repository.find_by_id(alarm_id)

        if alarm is None:
            return {
                "success": False,
                "message": "Alarm not found"
            }

        alarm_event = self.alarm_event_repository.create(alarm.id, alarm.user_id)

        return {
            "success": True,
            "message": "Alarm triggered successfully",
            "alarm_event": self._alarm_event_to_dict(alarm_event)
        }

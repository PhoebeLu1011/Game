from datetime import datetime

from serializers import serialize_alarm_event
from utils.alarm_rules import RING_SECONDS, SNOOZE_MINUTES
from utils.service_results import ErrorCode, failure


class AlarmEventService:
    def __init__(self, alarm_repository, alarm_event_repository, reward_service=None):
        self.alarm_repository = alarm_repository
        self.alarm_event_repository = alarm_event_repository
        self.reward_service = reward_service

    def _event_result(self, alarm_event, message):
        now = datetime.now()
        seconds_remaining = 0
        if alarm_event.ring_deadline_at and alarm_event.status == "triggered":
            seconds_remaining = max(
                0,
                int((alarm_event.ring_deadline_at - now).total_seconds())
            )

        return {
            "success": True,
            "message": message,
            "alarm_event": serialize_alarm_event(alarm_event),
            "server_time": now.isoformat(),
            "seconds_remaining": seconds_remaining,
            "total_failures": alarm_event.snooze_count + alarm_event.failed_attempts,
            "reward": None,
        }

    def _find_owned_event(self, alarm_event_id, user_id):
        alarm_event = self.alarm_event_repository.find_by_id(alarm_event_id)
        if alarm_event is None or int(alarm_event.user_id) != int(user_id):
            return None
        return alarm_event

    def trigger_alarm(self, alarm_id, user_id):
        alarm = self.alarm_repository.find_by_id(alarm_id)

        if alarm is None:
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")

        if int(alarm.user_id) != int(user_id):
            return failure(ErrorCode.NOT_FOUND, "Alarm not found")

        if not alarm.is_active:
            return failure(ErrorCode.CONFLICT, "Alarm is not active")

        alarm_event = self.alarm_event_repository.get_or_create_daily_event(
            alarm.id,
            alarm.user_id,
            alarm.alarm_sound_id,
            RING_SECONDS,
        )

        return self._event_result(alarm_event, "Alarm triggered successfully")

    def trigger_due_alarm(self, user_id, window_seconds=60):
        alarm = self.alarm_repository.find_due_by_user_id(user_id, window_seconds)
        if alarm is None:
            return {
                "success": True,
                "message": "No due alarm",
                "alarm_event": None,
            }
        alarm_event = self.alarm_event_repository.get_or_create_daily_event(
            alarm.id,
            alarm.user_id,
            alarm.alarm_sound_id,
            RING_SECONDS,
        )
        if alarm_event.status in ("completed", "failed"):
            return {
                "success": True,
                "message": "Today's alarm event already ended",
                "alarm_event": None,
            }
        return self._event_result(alarm_event, "Due alarm triggered")

    def get_status(self, alarm_event_id, user_id):
        alarm_event = self._find_owned_event(alarm_event_id, user_id)
        if alarm_event is None:
            return failure(ErrorCode.NOT_FOUND, "Alarm event not found")
        result = self._event_result(alarm_event, "Alarm event status")
        if self.reward_service is not None:
            result["reward"] = self.reward_service.find_by_alarm_event_id(alarm_event.id)
        return result

    def start(self, alarm_event_id, user_id):
        existing = self._find_owned_event(alarm_event_id, user_id)
        if existing is None:
            return failure(ErrorCode.NOT_FOUND, "Alarm event not found")
        if existing.status in ("completed", "failed"):
            return failure(ErrorCode.CONFLICT, "Alarm event already ended")

        alarm_event = self.alarm_event_repository.begin_game(alarm_event_id, user_id)
        if alarm_event is None:
            return failure(ErrorCode.CONFLICT, "Alarm can no longer be started")
        return self._event_result(alarm_event, "Alarm game started")

    def timeout(self, alarm_event_id, user_id):
        existing = self.alarm_event_repository.find_by_id_for_update(alarm_event_id)
        if existing is not None and int(existing.user_id) != int(user_id):
            existing = None
        if existing is None:
            return failure(ErrorCode.NOT_FOUND, "Alarm event not found")
        if existing.status in ("completed", "failed"):
            result = self._event_result(existing, "Alarm event already ended")
            if self.reward_service is not None:
                result["reward"] = self.reward_service.find_by_alarm_event_id(existing.id)
            return result

        if (
            existing.status != "triggered"
            or existing.ring_deadline_at is None
            or existing.ring_deadline_at > datetime.now()
        ):
            return failure(
                ErrorCode.CONFLICT,
                "Alarm countdown has not expired",
            )

        existing.apply_timeout()
        alarm_event = self.alarm_event_repository.record_timeout(
            alarm_event_id,
            user_id,
            existing.snooze_count,
            existing.status,
            SNOOZE_MINUTES,
        )
        if alarm_event is None:
            return failure(
                ErrorCode.CONFLICT,
                "Alarm countdown has not expired",
            )
        result = self._event_result(alarm_event, "Alarm timeout recorded")
        if self.reward_service is not None:
            result["reward"] = self.reward_service.settle_if_terminal(alarm_event)
        return result

    def wake(self, alarm_event_id, user_id):
        existing = self._find_owned_event(alarm_event_id, user_id)
        if existing is None:
            return failure(ErrorCode.NOT_FOUND, "Alarm event not found")
        if existing.status in ("completed", "failed"):
            return failure(ErrorCode.CONFLICT, "Alarm event already ended")

        alarm_event = self.alarm_event_repository.wake(alarm_event_id, user_id, RING_SECONDS)
        if alarm_event is None:
            return failure(ErrorCode.CONFLICT, "Snooze period has not ended")
        return self._event_result(alarm_event, "Alarm ringing resumed")

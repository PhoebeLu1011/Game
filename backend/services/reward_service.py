from datetime import timedelta

from serializers import serialize_daily_wake_result


LEVEL_COSTS = {
    2: 2, 3: 3, 4: 5, 5: 5, 6: 8, 7: 8, 8: 8,
    9: 11, 10: 11, 11: 14, 12: 14, 13: 14, 14: 17, 15: 17,
}


class RewardService:
    def __init__(self, user_profile_repository, daily_wake_result_repository):
        self.user_profile_repository = user_profile_repository
        self.daily_wake_result_repository = daily_wake_result_repository

    def settle_if_terminal(self, alarm_event):
        if alarm_event.status not in ("completed", "failed"):
            return None

        existing = self.daily_wake_result_repository.find_by_alarm_event_id(alarm_event.id)
        if existing is not None:
            return serialize_daily_wake_result(existing)

        profile = self.user_profile_repository.find_by_user_id_for_update(alarm_event.user_id)
        if profile is None:
            raise RuntimeError("User profile not found")

        existing_today = self.daily_wake_result_repository.find_by_user_and_date(
            alarm_event.user_id,
            alarm_event.trigger_date,
        )
        if existing_today is not None:
            return serialize_daily_wake_result(existing_today)

        is_success = alarm_event.status == "completed"
        exp_gained = 1 if is_success else 0
        exp_after = profile.exp + exp_gained
        level_after = self.calculate_level(exp_after)

        if is_success:
            yesterday = alarm_event.trigger_date - timedelta(days=1)
            streak_after = profile.streak_count + 1 if profile.last_success_date == yesterday else 1
            difficulty_after = self.success_difficulty(streak_after)
            last_success_date = alarm_event.trigger_date
        else:
            streak_after = 0
            difficulty_after = self.failure_difficulty(profile.current_difficulty)
            last_success_date = profile.last_success_date

        self.user_profile_repository.update_progress(
            alarm_event.user_id,
            exp_after,
            level_after,
            streak_after,
            difficulty_after,
            last_success_date,
        )
        result = self.daily_wake_result_repository.create({
            "user_id": alarm_event.user_id,
            "alarm_event_id": alarm_event.id,
            "result_date": alarm_event.trigger_date,
            "is_success": is_success,
            "exp_gained": exp_gained,
            "level_before": profile.level,
            "level_after": level_after,
            "streak_before": profile.streak_count,
            "streak_after": streak_after,
            "difficulty_before": profile.current_difficulty,
            "difficulty_after": difficulty_after,
        })
        return serialize_daily_wake_result(result)

    def find_by_alarm_event_id(self, alarm_event_id):
        return serialize_daily_wake_result(
            self.daily_wake_result_repository.find_by_alarm_event_id(alarm_event_id)
        )

    @staticmethod
    def calculate_level(total_exp):
        level = 1
        required_exp = 0
        for next_level in range(2, 16):
            required_exp += LEVEL_COSTS[next_level]
            if total_exp < required_exp:
                break
            level = next_level
        return level

    @staticmethod
    def success_difficulty(streak_count):
        if streak_count >= 7:
            return 1
        if streak_count >= 3:
            return 2
        return 3

    @staticmethod
    def failure_difficulty(current_difficulty):
        if current_difficulty <= 2:
            return 3
        if current_difficulty == 3:
            return 4
        return 5

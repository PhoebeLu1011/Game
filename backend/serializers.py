def _isoformat(value):
    return value.isoformat() if value else None


def serialize_user(user):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
    }


def serialize_profile(profile):
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "exp": profile.exp,
        "level": profile.level,
        "streak_count": profile.streak_count,
        "current_difficulty": profile.current_difficulty,
        "has_seen_story": profile.has_seen_story,
        "last_success_date": _isoformat(profile.last_success_date),
        "updated_at": _isoformat(profile.updated_at),
    }


def serialize_alarm(alarm):
    return {
        "id": alarm.id,
        "user_id": alarm.user_id,
        "alarm_sound_id": alarm.alarm_sound_id,
        "alarm_time": _isoformat(alarm.alarm_time),
        "label": alarm.label,
        "is_active": alarm.is_active,
        "created_at": _isoformat(alarm.created_at),
    }


def serialize_alarm_sound(alarm_sound, user_level):
    return {
        "id": alarm_sound.id,
        "name": alarm_sound.name,
        "unlock_level": alarm_sound.unlock_level,
        "is_unlocked": alarm_sound.unlock_level <= user_level,
    }


def serialize_alarm_event(alarm_event):
    return {
        "id": alarm_event.id,
        "alarm_id": alarm_event.alarm_id,
        "user_id": alarm_event.user_id,
        "alarm_sound_id": alarm_event.alarm_sound_id,
        "triggered_at": _isoformat(alarm_event.triggered_at),
        "status": alarm_event.status,
        "snooze_count": alarm_event.snooze_count,
        "monster_hp": alarm_event.monster_hp,
        "max_monster_hp": alarm_event.max_monster_hp,
        "failed_attempts": alarm_event.failed_attempts,
        "wake_again_at": _isoformat(alarm_event.wake_again_at),
        "completed_at": _isoformat(alarm_event.completed_at),
        "ring_started_at": _isoformat(alarm_event.ring_started_at),
        "ring_deadline_at": _isoformat(alarm_event.ring_deadline_at),
        "trigger_date": _isoformat(alarm_event.trigger_date),
    }


def serialize_game_record(game_record):
    return {
        "id": game_record.id,
        "alarm_event_id": game_record.alarm_event_id,
        "user_id": game_record.user_id,
        "game_type": game_record.game_type,
        "difficulty": game_record.difficulty,
        "score": game_record.score,
        "attempts": game_record.attempts,
        "is_success": game_record.is_success,
        "damage": game_record.damage,
        "started_at": _isoformat(game_record.started_at),
        "completed_at": _isoformat(game_record.completed_at),
    }


def serialize_daily_wake_result(result):
    if result is None:
        return None
    return {
        "id": result.id,
        "user_id": result.user_id,
        "alarm_event_id": result.alarm_event_id,
        "result_date": _isoformat(result.result_date),
        "is_success": result.is_success,
        "exp_gained": result.exp_gained,
        "level_before": result.level_before,
        "level_after": result.level_after,
        "streak_before": result.streak_before,
        "streak_after": result.streak_after,
        "difficulty_before": result.difficulty_before,
        "difficulty_after": result.difficulty_after,
        "created_at": _isoformat(result.created_at),
    }

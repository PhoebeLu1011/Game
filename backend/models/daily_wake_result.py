from dataclasses import dataclass
from datetime import date, datetime
from typing import Optional


@dataclass
class DailyWakeResult:
    id: Optional[int]
    user_id: int
    alarm_event_id: int
    result_date: date
    is_success: bool
    exp_gained: int
    level_before: int
    level_after: int
    streak_before: int
    streak_after: int
    difficulty_before: int
    difficulty_after: int
    created_at: Optional[datetime] = None

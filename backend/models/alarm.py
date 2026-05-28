from dataclasses import dataclass
from datetime import date, time, datetime
from typing import Optional, List


@dataclass
class Alarm:
    id: Optional[int]
    user_id: int
    alarm_time: time
    label: Optional[str] = None
    is_active: bool = True

    repeat_type: str = "once"
    repeat_days: Optional[List[int]] = None

    alarm_date: Optional[date] = None
    repeat_until: Optional[date] = None

    created_at: Optional[datetime] = None
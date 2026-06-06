from dataclasses import dataclass
from datetime import time, datetime
from typing import Optional


@dataclass
class Alarm:
    id: Optional[int]
    user_id: int
    alarm_time: time
    alarm_sound_id: Optional[int] = None
    label: Optional[str] = None
    is_active: bool = True

    created_at: Optional[datetime] = None

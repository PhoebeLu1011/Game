from dataclasses import dataclass
from datetime import date, datetime
from typing import Optional


@dataclass
class AlarmEvent:
    id: Optional[int]
    alarm_id: int
    user_id: int
    triggered_at: datetime
    status: str = "triggered"
    snooze_count: int = 0
    monster_hp: int = 10
    max_monster_hp: int = 10
    failed_attempts: int = 0
    wake_again_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    ring_started_at: Optional[datetime] = None
    ring_deadline_at: Optional[datetime] = None
    trigger_date: Optional[date] = None

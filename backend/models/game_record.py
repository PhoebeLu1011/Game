from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class GameRecord:
    id: Optional[int]
    alarm_event_id: int
    user_id: int
    game_type: str
    difficulty: int
    score: int = 0
    attempts: int = 0
    is_success: bool = False
    damage: int = 0
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

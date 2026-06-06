from dataclasses import dataclass
from datetime import date, datetime
from typing import Optional


@dataclass
class UserProfile:
    id: Optional[int]
    user_id: int
    exp: int = 0
    level: int = 1
    streak_count: int = 0
    current_difficulty: int = 3
    has_seen_story: bool = False
    last_success_date: Optional[date] = None
    updated_at: Optional[datetime] = None

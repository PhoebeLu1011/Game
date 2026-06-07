from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class AlarmSound:
    id: Optional[int]
    name: str
    file_name: str
    unlock_level: int
    is_active: bool = True
    created_at: Optional[datetime] = None

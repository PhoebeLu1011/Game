from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class MemoryCardGame:
    id: Optional[int]
    game_record_id: int
    difficulty: int
    rows: int
    cols: int
    pair_count: int
    trap_count: int
    time_limit: int
    cards: list
    created_at: Optional[datetime] = None

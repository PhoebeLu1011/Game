from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class MazeGame:
    id: Optional[int]
    game_record_id: int
    maze_type: str
    difficulty: int
    rows: int
    cols: int
    start_row: int
    start_col: int
    exit_row: int
    exit_col: int
    grid: list
    echo_enabled: bool
    visible_radius: Optional[int]
    time_limit: int
    created_at: Optional[datetime] = None

from dataclasses import dataclass
from datetime import date, datetime
from typing import Optional

from utils.alarm_rules import MAX_FAILED_ATTEMPTS, MAX_SNOOZE_COUNT


@dataclass
class AlarmEvent:
    id: Optional[int]
    alarm_id: int
    user_id: int
    alarm_sound_id: int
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

    def apply_timeout(self):
        self.snooze_count += 1
        self.status = (
            "failed"
            if self.snooze_count >= MAX_SNOOZE_COUNT
            else "snoozed"
        )

    def apply_game_result(self, damage, is_success):
        self.monster_hp = max(self.monster_hp - damage, 0)
        if not is_success:
            self.failed_attempts += 1

        if self.monster_hp == 0:
            self.status = "completed"
        elif not is_success and self.failed_attempts >= MAX_FAILED_ATTEMPTS:
            self.status = "failed"
        elif is_success:
            self.status = "in_game"
        else:
            self.status = "triggered"

from models.alarm_event import AlarmEvent


class AlarmEventRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_alarm_event(self, row):
        if row is None:
            return None

        return AlarmEvent(
            id=row[0],
            alarm_id=row[1],
            user_id=row[2],
            triggered_at=row[3],
            status=row[4],
            snooze_count=row[5],
            monster_hp=row[6],
            max_monster_hp=row[7],
            failed_attempts=row[8],
            wake_again_at=row[9],
            completed_at=row[10]
        )

    def create(self, alarm_id: int, user_id: int):
        sql = """
        INSERT INTO alarm_events (alarm_id, user_id)
        VALUES (%s, %s)
        RETURNING
            id,
            alarm_id,
            user_id,
            triggered_at,
            status,
            snooze_count,
            monster_hp,
            max_monster_hp,
            failed_attempts,
            wake_again_at,
            completed_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_id, user_id))
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_alarm_event(row)

    def find_by_id(self, alarm_event_id: int):
        sql = """
        SELECT
            id,
            alarm_id,
            user_id,
            triggered_at,
            status,
            snooze_count,
            monster_hp,
            max_monster_hp,
            failed_attempts,
            wake_again_at,
            completed_at
        FROM alarm_events
        WHERE id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id,))
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def set_status(self, alarm_event_id: int, status: str):
        sql = """
        UPDATE alarm_events
        SET status = %s
        WHERE id = %s
        RETURNING
            id,
            alarm_id,
            user_id,
            triggered_at,
            status,
            snooze_count,
            monster_hp,
            max_monster_hp,
            failed_attempts,
            wake_again_at,
            completed_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (status, alarm_event_id))
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_alarm_event(row)

    def apply_game_result(self, alarm_event_id: int, damage: int, is_success: bool):
        sql = """
        UPDATE alarm_events
        SET
            monster_hp = GREATEST(monster_hp - %s, 0),
            failed_attempts = CASE
                WHEN %s THEN failed_attempts
                ELSE failed_attempts + 1
            END,
            status = CASE
                WHEN GREATEST(monster_hp - %s, 0) = 0 THEN 'completed'
                ELSE 'triggered'
            END,
            completed_at = CASE
                WHEN GREATEST(monster_hp - %s, 0) = 0 THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END
        WHERE id = %s
        RETURNING
            id,
            alarm_id,
            user_id,
            triggered_at,
            status,
            snooze_count,
            monster_hp,
            max_monster_hp,
            failed_attempts,
            wake_again_at,
            completed_at;
        """

        values = (damage, is_success, damage, damage, alarm_event_id)

        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_alarm_event(row)

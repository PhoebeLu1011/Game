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
            alarm_sound_id=row[3],
            triggered_at=row[4],
            status=row[5],
            snooze_count=row[6],
            monster_hp=row[7],
            max_monster_hp=row[8],
            failed_attempts=row[9],
            wake_again_at=row[10],
            completed_at=row[11],
            ring_started_at=row[12],
            ring_deadline_at=row[13],
            trigger_date=row[14],
        )

    def _returning_columns(self):
        return """
            id,
            alarm_id,
            user_id,
            alarm_sound_id,
            triggered_at,
            status,
            snooze_count,
            monster_hp,
            max_monster_hp,
            failed_attempts,
            wake_again_at,
            completed_at,
            ring_started_at,
            ring_deadline_at,
            trigger_date
        """

    def get_or_create_daily_event(
        self,
        alarm_id: int,
        user_id: int,
        alarm_sound_id: int,
        ring_seconds: int,
    ):
        sql = """
        INSERT INTO alarm_events (
            alarm_id,
            user_id,
            alarm_sound_id,
            ring_started_at,
            ring_deadline_at,
            trigger_date
        )
        VALUES (
            %s,
            %s,
            %s,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP + (%s * INTERVAL '1 second'),
            CURRENT_DATE
        )
        ON CONFLICT (alarm_id, trigger_date)
        DO UPDATE SET alarm_id = EXCLUDED.alarm_id
        RETURNING """ + self._returning_columns() + ";"

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_id, user_id, alarm_sound_id, ring_seconds))
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def find_by_id(self, alarm_event_id: int):
        sql = """
        SELECT
        """ + self._returning_columns() + """
        FROM alarm_events
        WHERE id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id,))
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def find_by_id_for_update(self, alarm_event_id: int):
        sql = """
        SELECT
        """ + self._returning_columns() + """
        FROM alarm_events
        WHERE id = %s
        FOR UPDATE;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id,))
            return self._row_to_alarm_event(cur.fetchone())

    def begin_game(self, alarm_event_id: int, user_id: int):
        sql = """
        UPDATE alarm_events
        SET status = 'in_game'
        WHERE id = %s
          AND user_id = %s
          AND status = 'triggered'
          AND ring_deadline_at > CURRENT_TIMESTAMP
        RETURNING """ + self._returning_columns() + ";"

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id, user_id))
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def record_timeout(
        self,
        alarm_event_id: int,
        user_id: int,
        snooze_count: int,
        next_status: str,
        snooze_minutes: int,
    ):
        sql = """
        UPDATE alarm_events
        SET
            snooze_count = %s,
            status = %s,
            wake_again_at = CASE
                WHEN %s = 'snoozed'
                    THEN CURRENT_TIMESTAMP + (%s * INTERVAL '1 minute')
                ELSE NULL
            END,
            completed_at = CASE
                WHEN %s = 'failed' THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END
        WHERE id = %s
          AND user_id = %s
          AND status = 'triggered'
          AND ring_deadline_at <= CURRENT_TIMESTAMP
        RETURNING """ + self._returning_columns() + ";"

        values = (
            snooze_count,
            next_status,
            next_status,
            snooze_minutes,
            next_status,
            alarm_event_id,
            user_id,
        )
        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def wake(self, alarm_event_id: int, user_id: int, ring_seconds: int):
        sql = """
        UPDATE alarm_events
        SET
            status = 'triggered',
            ring_started_at = CURRENT_TIMESTAMP,
            ring_deadline_at = CURRENT_TIMESTAMP + (%s * INTERVAL '1 second'),
            wake_again_at = NULL
        WHERE id = %s
          AND user_id = %s
          AND status = 'snoozed'
          AND wake_again_at <= CURRENT_TIMESTAMP
        RETURNING """ + self._returning_columns() + ";"

        with self.conn.cursor() as cur:
            cur.execute(sql, (ring_seconds, alarm_event_id, user_id))
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

    def update_game_result(
        self,
        alarm_event_id: int,
        monster_hp: int,
        failed_attempts: int,
        next_status: str,
        ring_seconds: int,
    ):
        sql = """
        UPDATE alarm_events
        SET
            monster_hp = %s,
            failed_attempts = %s,
            status = %s,
            completed_at = CASE
                WHEN %s IN ('completed', 'failed') THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END,
            ring_started_at = CASE
                WHEN %s = 'triggered' THEN CURRENT_TIMESTAMP
                ELSE ring_started_at
            END,
            ring_deadline_at = CASE
                WHEN %s = 'triggered'
                    THEN CURRENT_TIMESTAMP + (%s * INTERVAL '1 second')
                ELSE ring_deadline_at
            END
        WHERE id = %s
          AND status = 'in_game'
        RETURNING """ + self._returning_columns() + ";"

        values = (
            monster_hp,
            failed_attempts,
            next_status,
            next_status,
            next_status,
            next_status,
            ring_seconds,
            alarm_event_id,
        )

        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()

        return self._row_to_alarm_event(row)

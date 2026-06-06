from models.game_record import GameRecord


class GameRecordRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_game_record(self, row):
        if row is None:
            return None

        return GameRecord(
            id=row[0],
            alarm_event_id=row[1],
            user_id=row[2],
            game_type=row[3],
            difficulty=row[4],
            score=row[5],
            attempts=row[6],
            is_success=row[7],
            damage=row[8],
            started_at=row[9],
            completed_at=row[10]
        )

    def create(self, alarm_event_id: int, user_id: int, game_type: str, difficulty: int):
        sql = """
        INSERT INTO game_records (
            alarm_event_id,
            user_id,
            game_type,
            difficulty
        )
        VALUES (%s, %s, %s, %s)
        RETURNING
            id,
            alarm_event_id,
            user_id,
            game_type,
            difficulty,
            score,
            attempts,
            is_success,
            damage,
            started_at,
            completed_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id, user_id, game_type, difficulty))
            row = cur.fetchone()

        return self._row_to_game_record(row)

    def find_by_id(self, game_record_id: int):
        sql = """
        SELECT
            id,
            alarm_event_id,
            user_id,
            game_type,
            difficulty,
            score,
            attempts,
            is_success,
            damage,
            started_at,
            completed_at
        FROM game_records
        WHERE id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (game_record_id,))
            row = cur.fetchone()

        return self._row_to_game_record(row)

    def find_open_by_alarm_event_id(self, alarm_event_id: int):
        sql = """
        SELECT
            id,
            alarm_event_id,
            user_id,
            game_type,
            difficulty,
            score,
            attempts,
            is_success,
            damage,
            started_at,
            completed_at
        FROM game_records
        WHERE alarm_event_id = %s
          AND completed_at IS NULL
        ORDER BY id DESC
        LIMIT 1;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (alarm_event_id,))
            row = cur.fetchone()

        return self._row_to_game_record(row)

    def complete(self, game_record_id: int, score: int, attempts: int, is_success: bool, damage: int):
        sql = """
        UPDATE game_records
        SET
            score = %s,
            attempts = %s,
            is_success = %s,
            damage = %s,
            completed_at = CURRENT_TIMESTAMP
        WHERE id = %s
          AND completed_at IS NULL
        RETURNING
            id,
            alarm_event_id,
            user_id,
            game_type,
            difficulty,
            score,
            attempts,
            is_success,
            damage,
            started_at,
            completed_at;
        """

        values = (score, attempts, is_success, damage, game_record_id)

        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()

        return self._row_to_game_record(row)

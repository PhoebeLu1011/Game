from models.daily_wake_result import DailyWakeResult


class DailyWakeResultRepository:
    COLUMNS = """
        id, user_id, alarm_event_id, result_date, is_success, exp_gained,
        level_before, level_after, streak_before, streak_after,
        difficulty_before, difficulty_after, created_at
    """

    def __init__(self, conn):
        self.conn = conn

    def _row_to_result(self, row):
        if row is None:
            return None
        return DailyWakeResult(*row)

    def find_by_alarm_event_id(self, alarm_event_id):
        with self.conn.cursor() as cur:
            cur.execute(
                "SELECT " + self.COLUMNS + " FROM daily_wake_results WHERE alarm_event_id = %s;",
                (alarm_event_id,),
            )
            return self._row_to_result(cur.fetchone())

    def find_by_user_and_date(self, user_id, result_date):
        with self.conn.cursor() as cur:
            cur.execute(
                "SELECT " + self.COLUMNS + " FROM daily_wake_results WHERE user_id = %s AND result_date = %s;",
                (user_id, result_date),
            )
            return self._row_to_result(cur.fetchone())

    def create(self, data):
        sql = """
        INSERT INTO daily_wake_results (
            user_id, alarm_event_id, result_date, is_success, exp_gained,
            level_before, level_after, streak_before, streak_after,
            difficulty_before, difficulty_after
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING """ + self.COLUMNS + ";"
        values = (
            data["user_id"], data["alarm_event_id"], data["result_date"],
            data["is_success"], data["exp_gained"], data["level_before"],
            data["level_after"], data["streak_before"], data["streak_after"],
            data["difficulty_before"], data["difficulty_after"],
        )
        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            return self._row_to_result(cur.fetchone())

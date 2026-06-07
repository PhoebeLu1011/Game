from models.alarm import Alarm


class AlarmRepository:
    COLUMNS = """
        id,
        user_id,
        alarm_sound_id,
        alarm_time,
        label,
        is_active,
        created_at
    """

    def __init__(self, db):
        self.db = db

    def _row_to_alarm(self, row):
        if row is None:
            return None
        return Alarm(
            id=row[0],
            user_id=row[1],
            alarm_sound_id=row[2],
            alarm_time=row[3],
            label=row[4],
            is_active=row[5],
            created_at=row[6],
        )

    def create(self, alarm_data):
        query = """
        INSERT INTO alarms (user_id, alarm_sound_id, alarm_time, label, is_active)
        VALUES (%s, %s, %s, %s, %s)
        RETURNING """ + self.COLUMNS + ";"
        values = (
            alarm_data["user_id"],
            alarm_data["alarm_sound_id"],
            alarm_data["alarm_time"],
            alarm_data.get("label"),
            alarm_data.get("is_active", True),
        )
        with self.db.cursor() as cursor:
            cursor.execute(query, values)
            return self._row_to_alarm(cursor.fetchone())

    def find_by_id(self, alarm_id):
        query = "SELECT " + self.COLUMNS + " FROM alarms WHERE id = %s;"
        with self.db.cursor() as cursor:
            cursor.execute(query, (alarm_id,))
            return self._row_to_alarm(cursor.fetchone())

    def find_by_user_id(self, user_id):
        query = "SELECT " + self.COLUMNS + """
        FROM alarms
        WHERE user_id = %s
        ORDER BY alarm_time ASC;
        """
        with self.db.cursor() as cursor:
            cursor.execute(query, (user_id,))
            return [self._row_to_alarm(row) for row in cursor.fetchall()]

    def find_due_by_user_id(self, user_id, window_seconds):
        query = "SELECT " + self.COLUMNS + """
        FROM alarms
        WHERE user_id = %s
          AND is_active = TRUE
          AND CURRENT_DATE + alarm_time <= CURRENT_TIMESTAMP
          AND CURRENT_DATE + alarm_time > CURRENT_TIMESTAMP - (%s * INTERVAL '1 second')
        ORDER BY alarm_time ASC
        LIMIT 1;
        """
        with self.db.cursor() as cursor:
            cursor.execute(query, (user_id, window_seconds))
            return self._row_to_alarm(cursor.fetchone())

    def update(self, alarm_id, alarm_data):
        query = """
        UPDATE alarms
        SET alarm_sound_id = %s, alarm_time = %s, label = %s, is_active = %s
        WHERE id = %s
        RETURNING """ + self.COLUMNS + ";"
        values = (
            alarm_data["alarm_sound_id"],
            alarm_data["alarm_time"],
            alarm_data.get("label"),
            alarm_data.get("is_active", True),
            alarm_id,
        )
        with self.db.cursor() as cursor:
            cursor.execute(query, values)
            return self._row_to_alarm(cursor.fetchone())

    def delete(self, alarm_id):
        query = "DELETE FROM alarms WHERE id = %s RETURNING " + self.COLUMNS + ";"
        with self.db.cursor() as cursor:
            cursor.execute(query, (alarm_id,))
            return self._row_to_alarm(cursor.fetchone())

    def set_active(self, alarm_id, is_active):
        query = """
        UPDATE alarms
        SET is_active = %s
        WHERE id = %s
        RETURNING """ + self.COLUMNS + ";"
        with self.db.cursor() as cursor:
            cursor.execute(query, (is_active, alarm_id))
            return self._row_to_alarm(cursor.fetchone())

    def deactivate_all_by_user_id(self, user_id):
        with self.db.cursor() as cursor:
            cursor.execute("UPDATE alarms SET is_active = FALSE WHERE user_id = %s;", (user_id,))

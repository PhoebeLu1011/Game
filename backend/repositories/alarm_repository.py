from models.alarm import Alarm


class AlarmRepository:
    def __init__(self, db):
        self.db = db

    def _row_to_alarm(self, row):
        if row is None:
            return None

        return Alarm(
            id=row[0],
            user_id=row[1],
            alarm_time=row[2],
            label=row[3],
            is_active=row[4],
            repeat_type=row[5],
            repeat_days=row[6],
            alarm_date=row[7],
            repeat_until=row[8],
            created_at=row[9]
        )

    def create(self, alarm_data):
        query = """
        INSERT INTO alarms (
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until
        )
        VALUES (
            %s, %s, %s, %s, %s, %s, %s, %s
        )
        RETURNING
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at;
        """

        values = (
            alarm_data["user_id"],
            alarm_data["alarm_time"],
            alarm_data.get("label"),
            alarm_data.get("is_active", True),
            alarm_data.get("repeat_type", "once"),
            alarm_data.get("repeat_days"),
            alarm_data.get("alarm_date"),
            alarm_data.get("repeat_until"),
        )

        with self.db.cursor() as cursor:
            cursor.execute(query, values)
            row = cursor.fetchone()
            self.db.commit()
            return self._row_to_alarm(row)

    def find_by_id(self, alarm_id):
        query = """
        SELECT
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at
        FROM alarms
        WHERE id = %s;
        """

        with self.db.cursor() as cursor:
            cursor.execute(query, (alarm_id,))
            return self._row_to_alarm(cursor.fetchone())

    def find_by_user_id(self, user_id):
        query = """
        SELECT
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at
        FROM alarms
        WHERE user_id = %s
        ORDER BY alarm_time ASC;
        """

        with self.db.cursor() as cursor:
            cursor.execute(query, (user_id,))
            return [self._row_to_alarm(row) for row in cursor.fetchall()]

    def update(self, alarm_id, alarm_data):
        query = """
        UPDATE alarms
        SET
            alarm_time = %s,
            label = %s,
            is_active = %s,
            repeat_type = %s,
            repeat_days = %s,
            alarm_date = %s,
            repeat_until = %s
        WHERE id = %s
        RETURNING
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at;
        """

        values = (
            alarm_data["alarm_time"],
            alarm_data.get("label"),
            alarm_data.get("is_active", True),
            alarm_data.get("repeat_type", "once"),
            alarm_data.get("repeat_days"),
            alarm_data.get("alarm_date"),
            alarm_data.get("repeat_until"),
            alarm_id,
        )

        with self.db.cursor() as cursor:
            cursor.execute(query, values)
            row = cursor.fetchone()
            self.db.commit()
            return self._row_to_alarm(row)

    def delete(self, alarm_id):
        query = """
        DELETE FROM alarms
        WHERE id = %s
        RETURNING
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at;
        """

        with self.db.cursor() as cursor:
            cursor.execute(query, (alarm_id,))
            row = cursor.fetchone()
            self.db.commit()
            return self._row_to_alarm(row)

    def set_active(self, alarm_id, is_active):
        query = """
        UPDATE alarms
        SET is_active = %s
        WHERE id = %s
        RETURNING
            id,
            user_id,
            alarm_time,
            label,
            is_active,
            repeat_type,
            repeat_days,
            alarm_date,
            repeat_until,
            created_at;
        """

        with self.db.cursor() as cursor:
            cursor.execute(query, (is_active, alarm_id))
            row = cursor.fetchone()
            self.db.commit()
            return self._row_to_alarm(row)

    def deactivate_all_by_user_id(self, user_id):
        query = """
        UPDATE alarms
        SET is_active = FALSE
        WHERE user_id = %s;
        """

        with self.db.cursor() as cursor:
            cursor.execute(query, (user_id,))
            self.db.commit()

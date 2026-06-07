from models.alarm_sound import AlarmSound


class AlarmSoundRepository:
    COLUMNS = """
        id,
        name,
        file_name,
        unlock_level,
        is_active,
        created_at
    """

    def __init__(self, db):
        self.db = db

    @staticmethod
    def _row_to_alarm_sound(row):
        if row is None:
            return None
        return AlarmSound(
            id=row[0],
            name=row[1],
            file_name=row[2],
            unlock_level=row[3],
            is_active=row[4],
            created_at=row[5],
        )

    def find_all_active(self):
        query = "SELECT " + self.COLUMNS + """
        FROM alarm_sounds
        WHERE is_active = TRUE
        ORDER BY unlock_level ASC;
        """
        with self.db.cursor() as cursor:
            cursor.execute(query)
            return [self._row_to_alarm_sound(row) for row in cursor.fetchall()]

    def find_by_id(self, alarm_sound_id):
        query = "SELECT " + self.COLUMNS + """
        FROM alarm_sounds
        WHERE id = %s;
        """
        with self.db.cursor() as cursor:
            cursor.execute(query, (alarm_sound_id,))
            return self._row_to_alarm_sound(cursor.fetchone())

    def find_default(self):
        query = "SELECT " + self.COLUMNS + """
        FROM alarm_sounds
        WHERE is_active = TRUE
        ORDER BY unlock_level ASC
        LIMIT 1;
        """
        with self.db.cursor() as cursor:
            cursor.execute(query)
            return self._row_to_alarm_sound(cursor.fetchone())

from models.user_profile import UserProfile


class UserProfileRepository:
    COLUMNS = """
        id,
        user_id,
        exp,
        level,
        streak_count,
        current_difficulty,
        has_seen_story,
        last_success_date,
        updated_at
    """

    def __init__(self, conn):
        self.conn = conn

    @staticmethod
    def _row_to_user_profile(row):
        if row is None:
            return None
        return UserProfile(
            id=row[0],
            user_id=row[1],
            exp=row[2],
            level=row[3],
            streak_count=row[4],
            current_difficulty=row[5],
            has_seen_story=row[6],
            last_success_date=row[7],
            updated_at=row[8],
        )

    def find_by_user_id(self, user_id):
        sql = "SELECT " + self.COLUMNS + """
        FROM user_profiles
        WHERE user_id = %s;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            return self._row_to_user_profile(cur.fetchone())

    def find_by_user_id_for_update(self, user_id):
        sql = "SELECT " + self.COLUMNS + """
        FROM user_profiles
        WHERE user_id = %s
        FOR UPDATE;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            return self._row_to_user_profile(cur.fetchone())

    def create_for_user(self, user_id):
        sql = """
        INSERT INTO user_profiles (user_id)
        VALUES (%s)
        RETURNING """ + self.COLUMNS + ";"
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            return self._row_to_user_profile(cur.fetchone())

    def mark_story_seen(self, user_id):
        sql = """
        UPDATE user_profiles
        SET has_seen_story = TRUE,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = %s
        RETURNING """ + self.COLUMNS + ";"
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            return self._row_to_user_profile(cur.fetchone())

    def update_progress(
        self,
        user_id,
        exp,
        level,
        streak_count,
        current_difficulty,
        last_success_date,
    ):
        sql = """
        UPDATE user_profiles
        SET exp = %s,
            level = %s,
            streak_count = %s,
            current_difficulty = %s,
            last_success_date = %s,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = %s
        RETURNING """ + self.COLUMNS + ";"
        values = (
            exp,
            level,
            streak_count,
            current_difficulty,
            last_success_date,
            user_id,
        )
        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            return self._row_to_user_profile(cur.fetchone())

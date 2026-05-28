from models.user_profile import UserProfile


class UserProfileRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_user_profile(self, row):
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
            updated_at=row[7]
        )

    def create_for_user(self, user_id: int):
        sql = """
        INSERT INTO user_profiles (user_id)
        VALUES (%s)
        RETURNING
            id,
            user_id,
            exp,
            level,
            streak_count,
            current_difficulty,
            has_seen_story,
            updated_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_user_profile(row)

    def find_by_user_id(self, user_id: int):
        sql = """
        SELECT
            id,
            user_id,
            exp,
            level,
            streak_count,
            current_difficulty,
            has_seen_story,
            updated_at
        FROM user_profiles
        WHERE user_id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()

        return self._row_to_user_profile(row)

    def mark_story_seen(self, user_id: int):
        sql = """
        UPDATE user_profiles
        SET
            has_seen_story = TRUE,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = %s
        RETURNING
            id,
            user_id,
            exp,
            level,
            streak_count,
            current_difficulty,
            has_seen_story,
            updated_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_user_profile(row)

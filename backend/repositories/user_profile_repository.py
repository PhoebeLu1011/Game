class SimpleUserProfile:
    def __init__(self, id, user_id, exp=0, level=1, streak_count=0, current_difficulty=3,
                 has_seen_story=False, last_success_date=None, updated_at=None):
        self.id = id
        self.user_id = user_id
        self.exp = exp
        self.level = level
        self.streak_count = streak_count
        self.current_difficulty = current_difficulty
        self.has_seen_story = has_seen_story
        self.last_success_date = last_success_date
        self.updated_at = updated_at


class UserProfileRepository:
    def __init__(self, conn):
        self.conn = conn

    def find_by_user_id(self, user_id):
        sql = """
        SELECT id, user_id, exp, level, streak_count, current_difficulty,
               has_seen_story, last_success_date, updated_at
        FROM user_profiles
        WHERE user_id = %s;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()

        if row is None:
            return None

        return SimpleUserProfile(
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

    def find_by_user_id_for_update(self, user_id):
        sql = """
        SELECT id, user_id, exp, level, streak_count, current_difficulty,
               has_seen_story, last_success_date, updated_at
        FROM user_profiles
        WHERE user_id = %s
        FOR UPDATE;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()
        if row is None:
            return None
        return SimpleUserProfile(
            id=row[0], user_id=row[1], exp=row[2], level=row[3],
            streak_count=row[4], current_difficulty=row[5],
            has_seen_story=row[6], last_success_date=row[7], updated_at=row[8],
        )

    def create_for_user(self, user_id):
        sql = """
        INSERT INTO user_profiles (user_id)
        VALUES (%s)
        RETURNING id, user_id, exp, level, streak_count, current_difficulty,
                  has_seen_story, last_success_date, updated_at;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()

        return SimpleUserProfile(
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

    def mark_story_seen(self, user_id):
        sql = """
        UPDATE user_profiles
        SET has_seen_story = TRUE,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = %s
        RETURNING id, user_id, exp, level, streak_count, current_difficulty,
                  has_seen_story, last_success_date, updated_at;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()

        if row is None:
            return None

        return SimpleUserProfile(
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

    def update_progress(self, user_id, exp, level, streak_count, current_difficulty, last_success_date):
        sql = """
        UPDATE user_profiles
        SET exp = %s,
            level = %s,
            streak_count = %s,
            current_difficulty = %s,
            last_success_date = %s,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = %s
        RETURNING id, user_id, exp, level, streak_count, current_difficulty,
                  has_seen_story, last_success_date, updated_at;
        """
        with self.conn.cursor() as cur:
            cur.execute(sql, (
                exp, level, streak_count, current_difficulty,
                last_success_date, user_id,
            ))
            row = cur.fetchone()
        if row is None:
            return None
        return SimpleUserProfile(
            id=row[0], user_id=row[1], exp=row[2], level=row[3],
            streak_count=row[4], current_difficulty=row[5],
            has_seen_story=row[6], last_success_date=row[7], updated_at=row[8],
        )

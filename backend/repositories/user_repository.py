from models.user import User


class UserRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_user(self, row):
        if row is None:
            return None

        return User(
            id=row[0],
            username=row[1],
            email=row[2],
            password_hash=row[3],
            created_at=row[4],
        )

    def create(self, username: str, email: str, password_hash: str) -> User:
        sql = """
        INSERT INTO users (username, email, password_hash)
        VALUES (%s, %s, %s)
        RETURNING id, username, email, password_hash, created_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (username, email, password_hash))
            row = cur.fetchone()

        return self._row_to_user(row)

    def find_by_email(self, email: str):
        sql = """
        SELECT id, username, email, password_hash, created_at
        FROM users
        WHERE email = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (email,))
            row = cur.fetchone()

        return self._row_to_user(row)

    def find_by_id(self, user_id: int):
        sql = """
        SELECT id, username, email, password_hash, created_at
        FROM users
        WHERE id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()

        return self._row_to_user(row)

    def update_username(self, user_id: int, username: str):
        sql = """
        UPDATE users
        SET username = %s
        WHERE id = %s
        RETURNING id, username, email, password_hash, created_at;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (username, user_id))
            row = cur.fetchone()

        return self._row_to_user(row)

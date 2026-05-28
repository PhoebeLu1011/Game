import json

from models.memory_card_game import MemoryCardGame


class MemoryCardGameRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_memory_card_game(self, row):
        if row is None:
            return None

        cards = row[8]
        if isinstance(cards, str):
            cards = json.loads(cards)

        return MemoryCardGame(
            id=row[0],
            game_record_id=row[1],
            difficulty=row[2],
            rows=row[3],
            cols=row[4],
            pair_count=row[5],
            trap_count=row[6],
            time_limit=row[7],
            cards=cards,
            created_at=row[9]
        )

    def create(self, game_record_id: int, config, cards):
        sql = """
        INSERT INTO memory_card_games (
            game_record_id,
            difficulty,
            rows,
            cols,
            pair_count,
            trap_count,
            time_limit,
            cards
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING
            id,
            game_record_id,
            difficulty,
            rows,
            cols,
            pair_count,
            trap_count,
            time_limit,
            cards,
            created_at;
        """

        values = (
            game_record_id,
            config["difficulty"],
            config["rows"],
            config["cols"],
            config["pair_count"],
            config["trap_count"],
            config["time_limit"],
            json.dumps(cards)
        )

        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_memory_card_game(row)

    def find_by_game_record_id(self, game_record_id: int):
        sql = """
        SELECT
            id,
            game_record_id,
            difficulty,
            rows,
            cols,
            pair_count,
            trap_count,
            time_limit,
            cards,
            created_at
        FROM memory_card_games
        WHERE game_record_id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (game_record_id,))
            row = cur.fetchone()

        return self._row_to_memory_card_game(row)

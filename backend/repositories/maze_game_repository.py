import json

from models.maze_game import MazeGame


class MazeGameRepository:
    def __init__(self, conn):
        self.conn = conn

    def _row_to_maze_game(self, row):
        if row is None:
            return None

        grid = row[10]
        if isinstance(grid, str):
            grid = json.loads(grid)

        return MazeGame(
            id=row[0],
            game_record_id=row[1],
            maze_type=row[2],
            difficulty=row[3],
            rows=row[4],
            cols=row[5],
            start_row=row[6],
            start_col=row[7],
            exit_row=row[8],
            exit_col=row[9],
            grid=grid,
            echo_enabled=row[11],
            visible_radius=row[12],
            time_limit=row[13],
            created_at=row[14]
        )

    def create(self, game_record_id: int, config, maze):
        sql = """
        INSERT INTO maze_games (
            game_record_id,
            maze_type,
            difficulty,
            rows,
            cols,
            start_row,
            start_col,
            exit_row,
            exit_col,
            grid,
            echo_enabled,
            visible_radius,
            time_limit
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING
            id,
            game_record_id,
            maze_type,
            difficulty,
            rows,
            cols,
            start_row,
            start_col,
            exit_row,
            exit_col,
            grid,
            echo_enabled,
            visible_radius,
            time_limit,
            created_at;
        """

        values = (
            game_record_id,
            config["maze_type"],
            config["difficulty"],
            config["rows"],
            config["cols"],
            maze["start"]["row"],
            maze["start"]["col"],
            maze["exit"]["row"],
            maze["exit"]["col"],
            json.dumps(maze["grid"]),
            config["echo_enabled"],
            config["visible_radius"],
            config["time_limit"]
        )

        with self.conn.cursor() as cur:
            cur.execute(sql, values)
            row = cur.fetchone()
            self.conn.commit()

        return self._row_to_maze_game(row)

    def find_by_game_record_id(self, game_record_id: int):
        sql = """
        SELECT
            id,
            game_record_id,
            maze_type,
            difficulty,
            rows,
            cols,
            start_row,
            start_col,
            exit_row,
            exit_col,
            grid,
            echo_enabled,
            visible_radius,
            time_limit,
            created_at
        FROM maze_games
        WHERE game_record_id = %s;
        """

        with self.conn.cursor() as cur:
            cur.execute(sql, (game_record_id,))
            row = cur.fetchone()

        return self._row_to_maze_game(row)

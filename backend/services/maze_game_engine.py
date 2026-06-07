import random
from datetime import datetime


MAZE_CONFIGS = {
    1: {"difficulty": 1, "maze_type": "normal", "rows": 5, "cols": 5, "echo_enabled": False, "visible_radius": None, "time_limit": 45},
    2: {"difficulty": 2, "maze_type": "normal", "rows": 7, "cols": 7, "echo_enabled": False, "visible_radius": None, "time_limit": 60},
    3: {"difficulty": 3, "maze_type": "echo", "rows": 7, "cols": 7, "echo_enabled": True, "visible_radius": None, "time_limit": 70},
    4: {"difficulty": 4, "maze_type": "echo", "rows": 9, "cols": 9, "echo_enabled": True, "visible_radius": 2, "time_limit": 90},
    5: {"difficulty": 5, "maze_type": "echo", "rows": 11, "cols": 11, "echo_enabled": True, "visible_radius": 1, "time_limit": 110},
}

MAZE_DIRECTIONS = {
    "up": (-1, 0),
    "down": (1, 0),
    "left": (0, -1),
    "right": (0, 1),
}


class MazeGameEngine:
    def create(self, difficulty):
        config = MAZE_CONFIGS[difficulty]
        rows = config["rows"]
        cols = config["cols"]
        grid = [
            [{"type": "wall", "is_revealed": False} for _ in range(cols)]
            for _ in range(rows)
        ]
        start = {"row": 1, "col": 1}
        exit_position = {"row": rows - 2, "col": cols - 2}

        self._carve_paths(grid, start["row"], start["col"])
        grid[start["row"]][start["col"]]["type"] = "start"
        grid[exit_position["row"]][exit_position["col"]]["type"] = "exit"
        self._apply_visibility(grid, start, config)

        maze = {"start": start, "exit": exit_position, "grid": grid}
        return config, maze, self._create_echo_hint(start, exit_position, config)

    def validate_submit(self, data, maze_game):
        moves = data.get("moves")
        move_path = data.get("move_path")
        time_used = data.get("time_used")
        reached_exit = data.get("reached_exit")
        final_position = data.get("final_position")

        if not isinstance(moves, int) or moves < 0:
            return "moves must be a non-negative integer"
        if not isinstance(move_path, list):
            return "move_path must be a list"
        if moves != len(move_path):
            return "moves must match move_path length"
        if not isinstance(time_used, int) or time_used < 0:
            return "time_used must be a non-negative integer"
        if not isinstance(reached_exit, bool):
            return "reached_exit must be a boolean"
        if not isinstance(final_position, dict):
            return "final_position must be an object"

        final_row = final_position.get("row")
        final_col = final_position.get("col")
        if not isinstance(final_row, int) or not isinstance(final_col, int):
            return "final_position row and col must be integers"
        if not self._is_inside_grid(maze_game, final_row, final_col):
            return "final_position is outside the maze"
        if self._is_expired(maze_game):
            return "Maze game expired"
        if moves > maze_game.rows * maze_game.cols * 3:
            return "moves is too high"
        if time_used > maze_game.time_limit:
            return "time_used exceeds the time limit"

        path_error, path_final_position = self._replay_path(maze_game, move_path)
        if path_error:
            return path_error
        if path_final_position != {"row": final_row, "col": final_col}:
            return "final_position does not match move_path"
        return None

    @staticmethod
    def is_success(data, maze_game):
        final_position = data.get("final_position")
        return (
            data.get("reached_exit") is True
            and final_position.get("row") == maze_game.exit_row
            and final_position.get("col") == maze_game.exit_col
        )

    def calculate_score(self, data, maze_game, is_success):
        if not is_success:
            return 0

        shortest_reasonable_path = (maze_game.rows - 2) + (maze_game.cols - 2)
        echo_bonus = 10 if maze_game.echo_enabled else 0
        move_penalty = max(0, data.get("moves") - shortest_reasonable_path) * 2
        time_penalty = max(0, data.get("time_used") - maze_game.time_limit // 2)
        return max(0, 100 + echo_bonus - move_penalty - time_penalty)

    def calculate_damage(self, data, maze_game, is_success):
        if not is_success:
            return 0

        score = self.calculate_score(data, maze_game, is_success)
        return 4 + min(maze_game.difficulty, 5) + min(score // 25, 4)

    def _carve_paths(self, grid, row, col):
        grid[row][col]["type"] = "path"
        directions = [(-2, 0), (2, 0), (0, -2), (0, 2)]
        random.shuffle(directions)

        for row_delta, col_delta in directions:
            next_row = row + row_delta
            next_col = col + col_delta
            if not self._is_inside_maze(grid, next_row, next_col):
                continue
            if grid[next_row][next_col]["type"] != "wall":
                continue

            grid[row + row_delta // 2][col + col_delta // 2]["type"] = "path"
            self._carve_paths(grid, next_row, next_col)

    @staticmethod
    def _is_inside_maze(grid, row, col):
        return 0 < row < len(grid) - 1 and 0 < col < len(grid[0]) - 1

    @staticmethod
    def _apply_visibility(grid, player_position, config):
        if config["visible_radius"] is None:
            for row in grid:
                for cell in row:
                    cell["is_revealed"] = True
            return

        radius = config["visible_radius"]
        for row_index, row in enumerate(grid):
            for col_index, cell in enumerate(row):
                distance = (
                    abs(row_index - player_position["row"])
                    + abs(col_index - player_position["col"])
                )
                cell["is_revealed"] = distance <= radius

    @staticmethod
    def _create_echo_hint(player_position, exit_position, config):
        if not config["echo_enabled"]:
            return None

        row_diff = exit_position["row"] - player_position["row"]
        col_diff = exit_position["col"] - player_position["col"]
        distance = abs(row_diff) + abs(col_diff)
        if abs(row_diff) > abs(col_diff):
            direction = "down" if row_diff > 0 else "up"
        else:
            direction = "right" if col_diff > 0 else "left"

        return {
            "direction": direction,
            "distance": distance,
            "intensity": round(max(0.2, min(1.0, 1 - distance * 0.08)), 2),
            "interval_ms": max(250, min(1200, distance * 180)),
        }

    def _replay_path(self, maze_game, move_path):
        row = maze_game.start_row
        col = maze_game.start_col

        for move in move_path:
            if not isinstance(move, str) or move not in MAZE_DIRECTIONS:
                return "move_path contains an invalid direction", None

            row_delta, col_delta = MAZE_DIRECTIONS[move]
            next_row = row + row_delta
            next_col = col + col_delta
            if not self._is_inside_grid(maze_game, next_row, next_col):
                return "move_path leaves the maze", None
            if maze_game.grid[next_row][next_col].get("type") == "wall":
                return "move_path crosses a wall", None
            row, col = next_row, next_col

        return None, {"row": row, "col": col}

    @staticmethod
    def _is_inside_grid(maze_game, row, col):
        return 0 <= row < maze_game.rows and 0 <= col < maze_game.cols

    @staticmethod
    def _is_expired(maze_game):
        elapsed_seconds = (datetime.now() - maze_game.created_at).total_seconds()
        return elapsed_seconds > maze_game.time_limit

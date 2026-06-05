import random
from datetime import datetime


MEMORY_CARD_CONFIGS = {
    1: {"difficulty": 1, "rows": 3, "cols": 4, "pair_count": 6, "trap_count": 0, "time_limit": 50},
    2: {"difficulty": 2, "rows": 4, "cols": 4, "pair_count": 8, "trap_count": 0, "time_limit": 65},
    3: {"difficulty": 3, "rows": 4, "cols": 5, "pair_count": 10, "trap_count": 0, "time_limit": 80},
    4: {"difficulty": 4, "rows": 5, "cols": 5, "pair_count": 12, "trap_count": 1, "time_limit": 100},
    5: {"difficulty": 5, "rows": 5, "cols": 6, "pair_count": 14, "trap_count": 2, "time_limit": 120},
}

MAZE_CONFIGS = {
    1: {"difficulty": 1, "maze_type": "normal", "rows": 5, "cols": 5, "echo_enabled": False, "visible_radius": None, "time_limit": 45},
    2: {"difficulty": 2, "maze_type": "normal", "rows": 7, "cols": 7, "echo_enabled": False, "visible_radius": None, "time_limit": 60},
    3: {"difficulty": 3, "maze_type": "echo", "rows": 7, "cols": 7, "echo_enabled": True, "visible_radius": None, "time_limit": 70},
    4: {"difficulty": 4, "maze_type": "echo", "rows": 9, "cols": 9, "echo_enabled": True, "visible_radius": 2, "time_limit": 90},
    5: {"difficulty": 5, "maze_type": "echo", "rows": 11, "cols": 11, "echo_enabled": True, "visible_radius": 1, "time_limit": 110},
}


class GameService:
    def __init__(
        self,
        alarm_event_repository,
        game_record_repository,
        user_profile_repository,
        memory_card_game_repository,
        maze_game_repository
    ):
        self.alarm_event_repository = alarm_event_repository
        self.game_record_repository = game_record_repository
        self.user_profile_repository = user_profile_repository
        self.memory_card_game_repository = memory_card_game_repository
        self.maze_game_repository = maze_game_repository

    def _game_record_to_dict(self, game_record):
        return {
            "id": game_record.id,
            "alarm_event_id": game_record.alarm_event_id,
            "user_id": game_record.user_id,
            "game_type": game_record.game_type,
            "difficulty": game_record.difficulty,
            "score": game_record.score,
            "attempts": game_record.attempts,
            "is_success": game_record.is_success,
            "damage": game_record.damage,
            "started_at": game_record.started_at.isoformat() if game_record.started_at else None,
            "completed_at": game_record.completed_at.isoformat() if game_record.completed_at else None
        }

    def start_game(self, alarm_event_id, game_type):
        if game_type not in ["memory_card", "echo"]:
            return {
                "success": False,
                "message": "game_type must be memory_card or echo"
            }

        alarm_event = self.alarm_event_repository.find_by_id(alarm_event_id)

        if alarm_event is None:
            return {
                "success": False,
                "message": "Alarm event not found"
            }

        profile = self.user_profile_repository.find_by_user_id(alarm_event.user_id)
        difficulty = self._get_game_difficulty(profile)
        game_record = self.game_record_repository.create(
            alarm_event_id=alarm_event.id,
            user_id=alarm_event.user_id,
            game_type=game_type,
            difficulty=difficulty
        )

        self.alarm_event_repository.set_status(alarm_event.id, "in_game")

        result = {
            "success": True,
            "message": "Game started successfully",
            "game_record": self._game_record_to_dict(game_record)
        }

        if game_type == "memory_card":
            config = MEMORY_CARD_CONFIGS[difficulty]
            cards = self._create_memory_cards(config)
            self.memory_card_game_repository.create(game_record.id, config, cards)
            result["memory_card_config"] = config
            result["memory_cards"] = cards

        if game_type == "echo":
            config = MAZE_CONFIGS[difficulty]
            maze = self._create_maze(config)
            self.maze_game_repository.create(game_record.id, config, maze)
            result["maze_config"] = config
            result["maze"] = maze
            result["echo_hint"] = self._create_echo_hint(
                maze["start"],
                maze["exit"],
                config
            )

        return result

    def submit_challenge(self, data):
        game_record_id = data.get("game_record_id")

        if game_record_id is None:
            return {
                "success": False,
                "message": "game_record_id is required"
            }

        game_record = self.game_record_repository.find_by_id(game_record_id)

        if game_record is None:
            return {
                "success": False,
                "message": "Game record not found"
            }

        if game_record.completed_at is not None:
            return {
                "success": False,
                "message": "Game record already completed"
            }

        if game_record.game_type == "memory_card":
            return self._submit_memory_card_challenge(data, game_record)

        if game_record.game_type == "echo":
            return self._submit_maze_challenge(data, game_record)

        return {
            "success": False,
            "message": "Unsupported game type"
        }

    def _submit_memory_card_challenge(self, data, game_record):

        memory_card_game = self.memory_card_game_repository.find_by_game_record_id(game_record.id)

        if memory_card_game is None:
            return {
                "success": False,
                "message": "Memory card game not found"
            }

        validation_error = self._validate_memory_card_submit(data, memory_card_game)
        if validation_error:
            return {
                "success": False,
                "message": validation_error
            }

        is_success = self._is_memory_card_success(data, memory_card_game)
        attempts = data.get("moves")
        score = self._calculate_memory_card_score(data, memory_card_game, is_success)
        damage = self._calculate_damage(data, is_success)

        completed_game_record = self.game_record_repository.complete(
            game_record_id=game_record.id,
            score=score,
            attempts=attempts,
            is_success=is_success,
            damage=damage
        )

        alarm_event = self.alarm_event_repository.apply_game_result(
            game_record.alarm_event_id,
            damage,
            is_success
        )

        return {
            "success": True,
            "message": "Challenge submitted successfully",
            "alarm_event": self._alarm_event_to_dict(alarm_event),
            "game_record": self._game_record_to_dict(completed_game_record)
        }

    def _submit_maze_challenge(self, data, game_record):
        maze_game = self.maze_game_repository.find_by_game_record_id(game_record.id)

        if maze_game is None:
            return {
                "success": False,
                "message": "Maze game not found"
            }

        validation_error = self._validate_maze_submit(data, maze_game)
        if validation_error:
            return {
                "success": False,
                "message": validation_error
            }

        is_success = self._is_maze_success(data, maze_game)
        attempts = data.get("moves")
        score = self._calculate_maze_score(data, maze_game, is_success)
        damage = self._calculate_maze_damage(data, maze_game, is_success)

        completed_game_record = self.game_record_repository.complete(
            game_record_id=game_record.id,
            score=score,
            attempts=attempts,
            is_success=is_success,
            damage=damage
        )

        alarm_event = self.alarm_event_repository.apply_game_result(
            game_record.alarm_event_id,
            damage,
            is_success
        )

        return {
            "success": True,
            "message": "Challenge submitted successfully",
            "alarm_event": self._alarm_event_to_dict(alarm_event),
            "game_record": self._game_record_to_dict(completed_game_record)
        }

    def _get_game_difficulty(self, profile):
        if profile is None:
            return 1

        return max(1, min(profile.current_difficulty, 5))

    def _create_memory_cards(self, config):
        cards = []

        for pair_index in range(1, config["pair_count"] + 1):
            value = f"symbol_{pair_index}"
            cards.append({
                "id": f"pair-{pair_index}-a",
                "type": "pair",
                "value": value,
                "status": "hidden"
            })
            cards.append({
                "id": f"pair-{pair_index}-b",
                "type": "pair",
                "value": value,
                "status": "hidden"
            })

        for trap_index in range(1, config["trap_count"] + 1):
            cards.append({
                "id": f"trap-{trap_index}",
                "type": "trap",
                "value": "trap",
                "status": "hidden"
            })

        self._shuffle_cards(cards)
        return cards

    def _shuffle_cards(self, cards):
        for index in range(len(cards) - 1, 0, -1):
            swap_index = random.randint(0, index)
            cards[index], cards[swap_index] = cards[swap_index], cards[index]

    def _create_maze(self, config):
        rows = config["rows"]
        cols = config["cols"]
        grid = [
            [{"type": "wall", "is_revealed": False} for _ in range(cols)]
            for _ in range(rows)
        ]
        start = {"row": 1, "col": 1}
        exit_position = {"row": rows - 2, "col": cols - 2}

        self._carve_maze_paths(grid, start["row"], start["col"])
        grid[start["row"]][start["col"]]["type"] = "start"
        grid[exit_position["row"]][exit_position["col"]]["type"] = "exit"
        self._apply_maze_visibility(grid, start, config)

        return {
            "start": start,
            "exit": exit_position,
            "grid": grid
        }

    def _carve_maze_paths(self, grid, row, col):
        grid[row][col]["type"] = "path"
        directions = [(-2, 0), (2, 0), (0, -2), (0, 2)]
        self._shuffle_cards(directions)

        for row_delta, col_delta in directions:
            next_row = row + row_delta
            next_col = col + col_delta

            if not self._is_inside_maze(grid, next_row, next_col):
                continue

            if grid[next_row][next_col]["type"] != "wall":
                continue

            wall_row = row + row_delta // 2
            wall_col = col + col_delta // 2
            grid[wall_row][wall_col]["type"] = "path"
            self._carve_maze_paths(grid, next_row, next_col)

    def _is_inside_maze(self, grid, row, col):
        return 0 < row < len(grid) - 1 and 0 < col < len(grid[0]) - 1

    def _apply_maze_visibility(self, grid, player_position, config):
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

    def _create_echo_hint(self, player_position, exit_position, config):
        if not config["echo_enabled"]:
            return None

        row_diff = exit_position["row"] - player_position["row"]
        col_diff = exit_position["col"] - player_position["col"]
        distance = abs(row_diff) + abs(col_diff)

        if abs(row_diff) > abs(col_diff):
            direction = "down" if row_diff > 0 else "up"
        else:
            direction = "right" if col_diff > 0 else "left"

        intensity = max(0.2, min(1.0, 1 - distance * 0.08))
        interval_ms = max(250, min(1200, distance * 180))

        return {
            "direction": direction,
            "distance": distance,
            "intensity": round(intensity, 2),
            "interval_ms": interval_ms
        }

    def _alarm_event_to_dict(self, alarm_event):
        return {
            "id": alarm_event.id,
            "alarm_id": alarm_event.alarm_id,
            "user_id": alarm_event.user_id,
            "triggered_at": alarm_event.triggered_at.isoformat() if alarm_event.triggered_at else None,
            "status": alarm_event.status,
            "snooze_count": alarm_event.snooze_count,
            "monster_hp": alarm_event.monster_hp,
            "max_monster_hp": alarm_event.max_monster_hp,
            "failed_attempts": alarm_event.failed_attempts,
            "wake_again_at": alarm_event.wake_again_at.isoformat() if alarm_event.wake_again_at else None,
            "completed_at": alarm_event.completed_at.isoformat() if alarm_event.completed_at else None
        }

    def _validate_memory_card_submit(self, data, memory_card_game):
        moves = data.get("moves")
        mistakes = data.get("mistakes")
        max_combo = data.get("max_combo")
        completed_card_ids = data.get("completed_card_ids")

        if not isinstance(moves, int) or moves < 0:
            return "moves must be a non-negative integer"

        if not isinstance(mistakes, int) or mistakes < 0:
            return "mistakes must be a non-negative integer"

        if not isinstance(max_combo, int) or max_combo < 0:
            return "max_combo must be a non-negative integer"

        if not isinstance(completed_card_ids, list):
            return "completed_card_ids must be a list"

        if self._is_memory_card_expired(memory_card_game):
            return "Memory card game expired"

        pair_card_count = memory_card_game.pair_count * 2
        max_reasonable_moves = pair_card_count * 4

        if moves > max_reasonable_moves:
            return "moves is too high"

        if max_combo > memory_card_game.pair_count:
            return "max_combo is too high"

        return None

    def _is_memory_card_success(self, data, memory_card_game):
        completed_card_ids = set(data.get("completed_card_ids"))
        required_pair_ids = {
            card["id"]
            for card in memory_card_game.cards
            if card["type"] == "pair"
        }
        trap_ids = {
            card["id"]
            for card in memory_card_game.cards
            if card["type"] == "trap"
        }

        return (
            required_pair_ids.issubset(completed_card_ids)
            and completed_card_ids.isdisjoint(trap_ids)
        )

    def _is_memory_card_expired(self, memory_card_game):
        elapsed_seconds = (datetime.now() - memory_card_game.created_at).total_seconds()
        return elapsed_seconds > memory_card_game.time_limit

    def _validate_maze_submit(self, data, maze_game):
        moves = data.get("moves")
        time_used = data.get("time_used")
        reached_exit = data.get("reached_exit")
        final_position = data.get("final_position")

        if not isinstance(moves, int) or moves < 0:
            return "moves must be a non-negative integer"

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

        if not self._is_position_inside_grid(maze_game, final_row, final_col):
            return "final_position is outside the maze"

        if self._is_maze_expired(maze_game):
            return "Maze game expired"

        max_reasonable_moves = maze_game.rows * maze_game.cols * 3

        if moves > max_reasonable_moves:
            return "moves is too high"

        if time_used > maze_game.time_limit:
            return "time_used exceeds the time limit"

        return None

    def _is_position_inside_grid(self, maze_game, row, col):
        return 0 <= row < maze_game.rows and 0 <= col < maze_game.cols

    def _is_maze_success(self, data, maze_game):
        final_position = data.get("final_position")

        return (
            data.get("reached_exit") is True
            and final_position.get("row") == maze_game.exit_row
            and final_position.get("col") == maze_game.exit_col
        )

    def _is_maze_expired(self, maze_game):
        elapsed_seconds = (datetime.now() - maze_game.created_at).total_seconds()
        return elapsed_seconds > maze_game.time_limit

    def _calculate_memory_card_score(self, data, memory_card_game, is_success):
        if not is_success:
            return 0

        moves = data.get("moves")
        mistakes = data.get("mistakes")
        max_combo = data.get("max_combo")
        base_score = 100
        combo_bonus = max_combo * 5
        mistake_penalty = mistakes * 5
        move_penalty = max(0, moves - memory_card_game.pair_count) * 2

        return max(0, base_score + combo_bonus - mistake_penalty - move_penalty)

    def _calculate_maze_score(self, data, maze_game, is_success):
        if not is_success:
            return 0

        moves = data.get("moves")
        time_used = data.get("time_used")
        shortest_reasonable_path = (maze_game.rows - 2) + (maze_game.cols - 2)
        base_score = 100
        echo_bonus = 10 if maze_game.echo_enabled else 0
        move_penalty = max(0, moves - shortest_reasonable_path) * 2
        time_penalty = max(0, time_used - maze_game.time_limit // 2)

        return max(0, base_score + echo_bonus - move_penalty - time_penalty)

    def _calculate_maze_damage(self, data, maze_game, is_success):
        if not is_success:
            return 0

        score = self._calculate_maze_score(data, maze_game, is_success)
        difficulty_bonus = min(maze_game.difficulty, 5)
        score_bonus = min(score // 25, 4)

        return 4 + difficulty_bonus + score_bonus

    def _calculate_damage(self, data, is_success):
        if not is_success:
            return 0

        max_combo = data.get("max_combo")
        return 5 + min(max_combo, 5)

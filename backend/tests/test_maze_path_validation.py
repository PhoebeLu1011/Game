import unittest
from datetime import datetime
from types import SimpleNamespace

from services.maze_game_engine import MazeGameEngine


class MazePathValidationTest(unittest.TestCase):
    def setUp(self):
        self.engine = MazeGameEngine()
        self.maze = SimpleNamespace(
            rows=3,
            cols=3,
            start_row=1,
            start_col=0,
            exit_row=1,
            exit_col=2,
            time_limit=60,
            created_at=datetime.now(),
            grid=[
                [{"type": "wall"}, {"type": "wall"}, {"type": "wall"}],
                [{"type": "start"}, {"type": "path"}, {"type": "exit"}],
                [{"type": "wall"}, {"type": "wall"}, {"type": "wall"}],
            ],
        )

    def _payload(self, move_path, final_position):
        return {
            "moves": len(move_path),
            "move_path": move_path,
            "time_used": 10,
            "reached_exit": final_position == {"row": 1, "col": 2},
            "final_position": final_position,
        }

    def test_accepts_valid_path_to_exit(self):
        payload = self._payload(["right", "right"], {"row": 1, "col": 2})

        self.assertIsNone(self.engine.validate_submit(payload, self.maze))
        self.assertTrue(self.engine.is_success(payload, self.maze))

    def test_rejects_path_that_leaves_maze(self):
        payload = self._payload(["left"], {"row": 1, "col": 0})

        self.assertEqual(
            self.engine.validate_submit(payload, self.maze),
            "move_path leaves the maze",
        )

    def test_rejects_path_that_crosses_wall(self):
        payload = self._payload(["up"], {"row": 1, "col": 0})

        self.assertEqual(
            self.engine.validate_submit(payload, self.maze),
            "move_path crosses a wall",
        )

    def test_rejects_final_position_that_does_not_match_path(self):
        payload = self._payload(["right"], {"row": 1, "col": 2})

        self.assertEqual(
            self.engine.validate_submit(payload, self.maze),
            "final_position does not match move_path",
        )

    def test_rejects_move_count_that_does_not_match_path(self):
        payload = self._payload(["right"], {"row": 1, "col": 1})
        payload["moves"] = 2

        self.assertEqual(
            self.engine.validate_submit(payload, self.maze),
            "moves must match move_path length",
        )

    def test_rejects_non_string_direction(self):
        payload = self._payload([{"right": True}], {"row": 1, "col": 0})

        self.assertEqual(
            self.engine.validate_submit(payload, self.maze),
            "move_path contains an invalid direction",
        )


if __name__ == "__main__":
    unittest.main()

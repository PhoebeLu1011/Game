import unittest
from datetime import datetime
from types import SimpleNamespace

from services.memory_card_game_engine import MemoryCardGameEngine


class MemoryCardGameEngineTest(unittest.TestCase):
    def setUp(self):
        self.engine = MemoryCardGameEngine()

    def test_create_contains_each_pair_twice(self):
        config, cards = self.engine.create(1)
        pair_cards = [card for card in cards if card["type"] == "pair"]

        self.assertEqual(len(pair_cards), config["pair_count"] * 2)
        self.assertEqual(len({card["value"] for card in pair_cards}), config["pair_count"])

    def test_success_requires_all_pair_cards_and_no_traps(self):
        game = SimpleNamespace(
            pair_count=1,
            time_limit=60,
            created_at=datetime.now(),
            cards=[
                {"id": "a", "type": "pair"},
                {"id": "b", "type": "pair"},
                {"id": "trap", "type": "trap"},
            ],
        )

        self.assertTrue(self.engine.is_success({"completed_card_ids": ["a", "b"]}, game))
        self.assertFalse(self.engine.is_success({"completed_card_ids": ["a"]}, game))
        self.assertFalse(
            self.engine.is_success(
                {"completed_card_ids": ["a", "b", "trap"]},
                game,
            )
        )


if __name__ == "__main__":
    unittest.main()

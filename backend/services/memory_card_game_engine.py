import random
from datetime import datetime


MEMORY_CARD_CONFIGS = {
    1: {"difficulty": 1, "rows": 3, "cols": 4, "pair_count": 6, "trap_count": 0, "time_limit": 50},
    2: {"difficulty": 2, "rows": 4, "cols": 4, "pair_count": 8, "trap_count": 0, "time_limit": 65},
    3: {"difficulty": 3, "rows": 4, "cols": 5, "pair_count": 10, "trap_count": 0, "time_limit": 80},
    4: {"difficulty": 4, "rows": 5, "cols": 5, "pair_count": 12, "trap_count": 1, "time_limit": 100},
    5: {"difficulty": 5, "rows": 5, "cols": 6, "pair_count": 14, "trap_count": 2, "time_limit": 120},
}


class MemoryCardGameEngine:
    def create(self, difficulty):
        config = MEMORY_CARD_CONFIGS[difficulty]
        cards = []

        for pair_index in range(1, config["pair_count"] + 1):
            value = f"symbol_{pair_index}"
            cards.extend([
                {
                    "id": f"pair-{pair_index}-a",
                    "type": "pair",
                    "value": value,
                    "status": "hidden",
                },
                {
                    "id": f"pair-{pair_index}-b",
                    "type": "pair",
                    "value": value,
                    "status": "hidden",
                },
            ])

        for trap_index in range(1, config["trap_count"] + 1):
            cards.append({
                "id": f"trap-{trap_index}",
                "type": "trap",
                "value": "trap",
                "status": "hidden",
            })

        random.shuffle(cards)
        return config, cards

    def validate_submit(self, data, memory_card_game):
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
        if self._is_expired(memory_card_game):
            return "Memory card game expired"

        pair_card_count = memory_card_game.pair_count * 2
        if moves > pair_card_count * 4:
            return "moves is too high"
        if max_combo > memory_card_game.pair_count:
            return "max_combo is too high"
        return None

    def is_success(self, data, memory_card_game):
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

    def calculate_score(self, data, memory_card_game, is_success):
        if not is_success:
            return 0

        combo_bonus = data.get("max_combo") * 5
        mistake_penalty = data.get("mistakes") * 5
        move_penalty = max(0, data.get("moves") - memory_card_game.pair_count) * 2
        return max(0, 100 + combo_bonus - mistake_penalty - move_penalty)

    @staticmethod
    def calculate_damage(data, is_success):
        if not is_success:
            return 0
        return 5 + min(data.get("max_combo"), 5)

    @staticmethod
    def _is_expired(memory_card_game):
        elapsed_seconds = (datetime.now() - memory_card_game.created_at).total_seconds()
        return elapsed_seconds > memory_card_game.time_limit

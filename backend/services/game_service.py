from serializers import serialize_alarm_event, serialize_game_record
from services.maze_game_engine import MazeGameEngine
from services.memory_card_game_engine import MemoryCardGameEngine
from utils.alarm_rules import MAX_FAILED_ATTEMPTS, RING_SECONDS
from utils.service_results import ErrorCode, failure


class GameService:
    def __init__(
        self,
        alarm_event_repository,
        game_record_repository,
        user_profile_repository,
        memory_card_game_repository,
        maze_game_repository,
        reward_service=None,
        memory_card_engine=None,
        maze_engine=None,
    ):
        self.alarm_event_repository = alarm_event_repository
        self.game_record_repository = game_record_repository
        self.user_profile_repository = user_profile_repository
        self.memory_card_game_repository = memory_card_game_repository
        self.maze_game_repository = maze_game_repository
        self.reward_service = reward_service
        self.memory_card_engine = memory_card_engine or MemoryCardGameEngine()
        self.maze_engine = maze_engine or MazeGameEngine()

    def start_game(self, alarm_event_id, game_type, user_id):
        if game_type not in ("memory_card", "echo"):
            return failure(
                ErrorCode.VALIDATION_ERROR,
                "game_type must be memory_card or echo",
            )

        alarm_event = self.alarm_event_repository.find_by_id_for_update(alarm_event_id)
        if alarm_event is None or alarm_event.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Alarm event not found")
        if alarm_event.status in ("completed", "failed"):
            return failure(ErrorCode.CONFLICT, "Alarm event already ended")
        if alarm_event.status != "in_game":
            return failure(
                ErrorCode.CONFLICT,
                "Alarm event must be started before starting a game",
            )
        if self.game_record_repository.find_open_by_alarm_event_id(alarm_event.id) is not None:
            return failure(
                ErrorCode.CONFLICT,
                "A game is already in progress for this alarm event",
            )

        profile = self.user_profile_repository.find_by_user_id(alarm_event.user_id)
        difficulty = self._get_game_difficulty(profile)
        game_record = self.game_record_repository.create(
            alarm_event_id=alarm_event.id,
            user_id=alarm_event.user_id,
            game_type=game_type,
            difficulty=difficulty,
        )
        result = {
            "success": True,
            "message": "Game started successfully",
            "game_record": serialize_game_record(game_record),
        }

        if game_type == "memory_card":
            config, cards = self.memory_card_engine.create(difficulty)
            self.memory_card_game_repository.create(game_record.id, config, cards)
            result.update(memory_card_config=config, memory_cards=cards)
        else:
            config, maze, echo_hint = self.maze_engine.create(difficulty)
            self.maze_game_repository.create(game_record.id, config, maze)
            result.update(maze_config=config, maze=maze, echo_hint=echo_hint)

        return result

    def submit_challenge(self, data, user_id):
        game_record_id = data.get("game_record_id")
        if game_record_id is None:
            return failure(ErrorCode.VALIDATION_ERROR, "game_record_id is required")

        game_record = self.game_record_repository.find_by_id(game_record_id)
        if game_record is None or game_record.user_id != user_id:
            return failure(ErrorCode.NOT_FOUND, "Game record not found")
        if game_record.completed_at is not None:
            return failure(ErrorCode.CONFLICT, "Game record already completed")

        alarm_event = self.alarm_event_repository.find_by_id_for_update(
            game_record.alarm_event_id
        )
        if alarm_event is None or alarm_event.status in ("completed", "failed"):
            return failure(ErrorCode.CONFLICT, "Alarm event already ended")
        if alarm_event.status != "in_game":
            return failure(ErrorCode.CONFLICT, "Alarm event is not in game")

        if game_record.game_type == "memory_card":
            return self._submit_memory_card(data, game_record, alarm_event)
        if game_record.game_type == "echo":
            return self._submit_maze(data, game_record, alarm_event)
        return failure(ErrorCode.VALIDATION_ERROR, "Unsupported game type")

    def _submit_memory_card(self, data, game_record, alarm_event):
        game = self.memory_card_game_repository.find_by_game_record_id(game_record.id)
        if game is None:
            return failure(ErrorCode.NOT_FOUND, "Memory card game not found")

        validation_error = self.memory_card_engine.validate_submit(data, game)
        if validation_error:
            return failure(ErrorCode.VALIDATION_ERROR, validation_error)

        is_success = self.memory_card_engine.is_success(data, game)
        return self._complete_challenge(
            game_record,
            alarm_event,
            attempts=data.get("moves"),
            score=self.memory_card_engine.calculate_score(data, game, is_success),
            damage=self.memory_card_engine.calculate_damage(data, is_success),
            is_success=is_success,
        )

    def _submit_maze(self, data, game_record, alarm_event):
        game = self.maze_game_repository.find_by_game_record_id(game_record.id)
        if game is None:
            return failure(ErrorCode.NOT_FOUND, "Maze game not found")

        validation_error = self.maze_engine.validate_submit(data, game)
        if validation_error:
            return failure(ErrorCode.VALIDATION_ERROR, validation_error)

        is_success = self.maze_engine.is_success(data, game)
        return self._complete_challenge(
            game_record,
            alarm_event,
            attempts=data.get("moves"),
            score=self.maze_engine.calculate_score(data, game, is_success),
            damage=self.maze_engine.calculate_damage(data, game, is_success),
            is_success=is_success,
        )

    def _complete_challenge(
        self,
        game_record,
        alarm_event,
        *,
        attempts,
        score,
        damage,
        is_success,
    ):
        completed_record = self.game_record_repository.complete(
            game_record_id=game_record.id,
            score=score,
            attempts=attempts,
            is_success=is_success,
            damage=damage,
        )
        if completed_record is None:
            return failure(ErrorCode.CONFLICT, "Game record already completed")

        alarm_event = self._apply_game_result(alarm_event, damage, is_success)
        if alarm_event is None:
            return failure(
                ErrorCode.CONFLICT,
                "Alarm event result could not be applied",
            )

        reward = self.reward_service.settle_if_terminal(alarm_event) if self.reward_service else None
        return {
            "success": True,
            "message": "Challenge submitted successfully",
            "alarm_event": serialize_alarm_event(alarm_event),
            "game_record": serialize_game_record(completed_record),
            "reward": reward,
        }

    def _apply_game_result(self, alarm_event, damage, is_success):
        monster_hp = max(alarm_event.monster_hp - damage, 0)
        failed_attempts = (
            alarm_event.failed_attempts
            if is_success
            else alarm_event.failed_attempts + 1
        )

        if monster_hp == 0:
            next_status = "completed"
        elif not is_success and failed_attempts >= MAX_FAILED_ATTEMPTS:
            next_status = "failed"
        elif is_success:
            next_status = "in_game"
        else:
            next_status = "triggered"

        return self.alarm_event_repository.update_game_result(
            alarm_event.id,
            monster_hp,
            failed_attempts,
            next_status,
            RING_SECONDS,
        )

    @staticmethod
    def _get_game_difficulty(profile):
        if profile is None:
            return 3
        return max(1, min(profile.current_difficulty, 5))

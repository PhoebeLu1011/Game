from flask import Blueprint, jsonify, request

from db import get_db_connection
from repositories.alarm_event_repository import AlarmEventRepository
from repositories.game_record_repository import GameRecordRepository
from repositories.maze_game_repository import MazeGameRepository
from repositories.memory_card_game_repository import MemoryCardGameRepository
from repositories.user_profile_repository import UserProfileRepository
from services.game_service import GameService

game_bp = Blueprint("game", __name__)


@game_bp.route("/start", methods=["POST"])
def start_game():
    data = request.get_json() or {}
    alarm_event_id = data.get("alarm_event_id")
    game_type = data.get("game_type")

    if alarm_event_id is None:
        return jsonify({
            "success": False,
            "message": "alarm_event_id is required"
        }), 400

    if game_type is None:
        return jsonify({
            "success": False,
            "message": "game_type is required"
        }), 400

    conn = get_db_connection()
    alarm_event_repository = AlarmEventRepository(conn)
    game_record_repository = GameRecordRepository(conn)
    user_profile_repository = UserProfileRepository(conn)
    memory_card_game_repository = MemoryCardGameRepository(conn)
    maze_game_repository = MazeGameRepository(conn)
    game_service = GameService(
        alarm_event_repository,
        game_record_repository,
        user_profile_repository,
        memory_card_game_repository,
        maze_game_repository
    )
    result = game_service.start_game(alarm_event_id, game_type)
    conn.close()

    status_code = 201 if result["success"] else 400
    return jsonify(result), status_code


@game_bp.route("/submit", methods=["POST"])
def submit_challenge():
    data = request.get_json() or {}

    conn = get_db_connection()
    alarm_event_repository = AlarmEventRepository(conn)
    game_record_repository = GameRecordRepository(conn)
    user_profile_repository = UserProfileRepository(conn)
    memory_card_game_repository = MemoryCardGameRepository(conn)
    maze_game_repository = MazeGameRepository(conn)
    game_service = GameService(
        alarm_event_repository,
        game_record_repository,
        user_profile_repository,
        memory_card_game_repository,
        maze_game_repository
    )
    result = game_service.submit_challenge(data)
    conn.close()

    status_code = 200 if result["success"] else 400
    return jsonify(result), status_code

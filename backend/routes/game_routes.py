from flask import Blueprint, jsonify, request

from factories.service_factory import create_game_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import ErrorCode, failure, status_code_for_result


game_bp = Blueprint("game", __name__)


@game_bp.route("/start", methods=["POST"])
@token_required
def start_game():
    data = request.get_json() or {}
    if data.get("alarm_event_id") is None:
        return jsonify(
            failure(ErrorCode.VALIDATION_ERROR, "alarm_event_id is required")
        ), 400
    if data.get("game_type") is None:
        return jsonify(
            failure(ErrorCode.VALIDATION_ERROR, "game_type is required")
        ), 400

    return run_route(
        lambda conn: create_game_service(conn).start_game(
            data["alarm_event_id"],
            data["game_type"],
            get_current_user_id(),
        ),
        lambda result: status_code_for_result(result, 201),
        write=True,
        log_message="Game start failed",
    )


@game_bp.route("/submit", methods=["POST"])
@token_required
def submit_challenge():
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_game_service(conn).submit_challenge(
            data,
            get_current_user_id(),
        ),
        status_code_for_result,
        write=True,
        log_message="Game submission failed",
    )

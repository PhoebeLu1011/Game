from pathlib import Path

from flask import Blueprint, current_app, jsonify, send_from_directory

from db import get_db_connection
from factories.service_factory import create_alarm_sound_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import ErrorCode, failure, status_code_for_result


alarm_sound_bp = Blueprint("alarm_sound", __name__)
ALARM_AUDIO_DIRECTORY = Path(__file__).resolve().parents[1] / "audio" / "alarms"


@alarm_sound_bp.route("", methods=["GET"])
@token_required
def list_alarm_sounds():
    return run_route(
        lambda conn: create_alarm_sound_service(conn).list_sounds(
            get_current_user_id()
        ),
        status_code_for_result,
        log_message="Alarm sound list lookup failed",
    )


@alarm_sound_bp.route("/<int:alarm_sound_id>/audio", methods=["GET"])
@token_required
def get_alarm_sound_audio(alarm_sound_id):
    conn = None
    try:
        conn = get_db_connection()
        result = create_alarm_sound_service(conn).get_unlocked_sound_file(
            alarm_sound_id,
            get_current_user_id(),
        )
        conn.rollback()
        if not result.get("success"):
            return jsonify(result), status_code_for_result(result)

        return send_from_directory(
            ALARM_AUDIO_DIRECTORY,
            result["file_name"],
            mimetype="audio/mpeg",
            conditional=True,
        )
    except Exception:
        current_app.logger.exception("Alarm sound audio lookup failed")
        if conn is not None:
            conn.rollback()
        return jsonify(failure(ErrorCode.INTERNAL_ERROR, "Server error")), 500
    finally:
        if conn is not None:
            conn.close()

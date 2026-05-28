from flask import Blueprint, jsonify, request

from db import get_db_connection
from repositories.alarm_event_repository import AlarmEventRepository
from repositories.alarm_repository import AlarmRepository
from services.alarm_event_service import AlarmEventService

alarm_event_bp = Blueprint("alarm_event", __name__)


@alarm_event_bp.route("", methods=["POST"])
def trigger_alarm():
    data = request.get_json() or {}
    alarm_id = data.get("alarm_id")

    if alarm_id is None:
        return jsonify({
            "success": False,
            "message": "alarm_id is required"
        }), 400

    conn = get_db_connection()
    alarm_repository = AlarmRepository(conn)
    alarm_event_repository = AlarmEventRepository(conn)
    alarm_event_service = AlarmEventService(alarm_repository, alarm_event_repository)
    result = alarm_event_service.trigger_alarm(alarm_id)
    conn.close()

    status_code = 201 if result["success"] else 404
    return jsonify(result), status_code

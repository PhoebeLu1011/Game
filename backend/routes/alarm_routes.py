from flask import Blueprint, jsonify, request

from db import get_db_connection
from repositories.alarm_repository import AlarmRepository
from services.alarm_service import AlarmService

alarm_bp = Blueprint("alarm", __name__)


def _get_alarm_service(conn):
    alarm_repository = AlarmRepository(conn)
    return AlarmService(alarm_repository)


@alarm_bp.route("", methods=["POST"])
def create_alarm():
    data = request.get_json() or {}
    user_id = data.get("user_id")

    if user_id is None:
        return jsonify({
            "success": False,
            "message": "user_id is required"
        }), 400

    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.create_alarm(user_id, data)
    conn.close()

    status_code = 201 if result["success"] else 400
    return jsonify(result), status_code


@alarm_bp.route("", methods=["GET"])
def get_user_alarms():
    user_id = request.args.get("user_id")

    if user_id is None:
        return jsonify({
            "success": False,
            "message": "user_id is required"
        }), 400

    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.get_user_alarms(user_id)
    conn.close()

    return jsonify(result), 200


@alarm_bp.route("/<int:alarm_id>", methods=["GET"])
def get_alarm(alarm_id):
    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.get_alarm_by_id(alarm_id)
    conn.close()

    status_code = 200 if result["success"] else 404
    return jsonify(result), status_code


@alarm_bp.route("/<int:alarm_id>", methods=["PUT"])
def update_alarm(alarm_id):
    data = request.get_json() or {}

    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.update_alarm(alarm_id, data)
    conn.close()

    status_code = 200 if result["success"] else 400
    return jsonify(result), status_code


@alarm_bp.route("/<int:alarm_id>", methods=["DELETE"])
def delete_alarm(alarm_id):
    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.delete_alarm(alarm_id)
    conn.close()

    status_code = 200 if result["success"] else 404
    return jsonify(result), status_code


@alarm_bp.route("/<int:alarm_id>/activate", methods=["PATCH"])
def activate_alarm(alarm_id):
    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.activate_alarm(alarm_id)
    conn.close()

    status_code = 200 if result["success"] else 404
    return jsonify(result), status_code


@alarm_bp.route("/<int:alarm_id>/deactivate", methods=["PATCH"])
def deactivate_alarm(alarm_id):
    conn = get_db_connection()
    alarm_service = _get_alarm_service(conn)
    result = alarm_service.deactivate_alarm(alarm_id)
    conn.close()

    status_code = 200 if result["success"] else 404
    return jsonify(result), status_code

from flask import Blueprint, jsonify, request

from factories.service_factory import create_alarm_event_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import ErrorCode, failure, status_code_for_result


alarm_event_bp = Blueprint("alarm_event", __name__)


@alarm_event_bp.route("", methods=["POST"])
@token_required
def trigger_alarm():
    data = request.get_json() or {}
    alarm_id = data.get("alarm_id")
    if alarm_id is None:
        return jsonify(failure(ErrorCode.VALIDATION_ERROR, "alarm_id is required")), 400

    return run_route(
        lambda conn: create_alarm_event_service(conn).trigger_alarm(
            alarm_id,
            get_current_user_id(),
        ),
        lambda result: status_code_for_result(result, 201),
        write=True,
        log_message="Alarm event trigger failed",
    )


@alarm_event_bp.route("/due", methods=["POST"])
@token_required
def trigger_due_alarm():
    return run_route(
        lambda conn: create_alarm_event_service(conn).trigger_due_alarm(
            get_current_user_id()
        ),
        status_code_for_result,
        write=True,
        log_message="Due alarm trigger failed",
    )


@alarm_event_bp.route("/<int:alarm_event_id>/status", methods=["GET"])
@token_required
def get_alarm_event_status(alarm_event_id):
    return _run_event_action(alarm_event_id, "get_status", write=False)


@alarm_event_bp.route("/<int:alarm_event_id>/start", methods=["POST"])
@token_required
def start_alarm_event(alarm_event_id):
    return _run_event_action(alarm_event_id, "start")


@alarm_event_bp.route("/<int:alarm_event_id>/timeout", methods=["POST"])
@token_required
def timeout_alarm_event(alarm_event_id):
    return _run_event_action(alarm_event_id, "timeout")


@alarm_event_bp.route("/<int:alarm_event_id>/wake", methods=["POST"])
@token_required
def wake_alarm_event(alarm_event_id):
    return _run_event_action(alarm_event_id, "wake")


def _run_event_action(alarm_event_id, action_name, write=True):
    return run_route(
        lambda conn: getattr(create_alarm_event_service(conn), action_name)(
            alarm_event_id,
            get_current_user_id(),
        ),
        status_code_for_result,
        write=write,
        log_message=f"Alarm event {action_name} failed",
    )

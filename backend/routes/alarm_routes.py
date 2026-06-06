from flask import Blueprint, request

from factories.service_factory import create_alarm_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import status_code_for_result


alarm_bp = Blueprint("alarm", __name__)


@alarm_bp.route("", methods=["POST"])
@token_required
def create_alarm():
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_alarm_service(conn).create_alarm(
            get_current_user_id(),
            data,
        ),
        lambda result: status_code_for_result(result, 201),
        write=True,
        log_message="Alarm creation failed",
    )


@alarm_bp.route("", methods=["GET"])
@token_required
def get_user_alarms():
    return run_route(
        lambda conn: create_alarm_service(conn).get_user_alarms(
            get_current_user_id()
        ),
        status_code_for_result,
        log_message="Alarm list lookup failed",
    )


@alarm_bp.route("/<int:alarm_id>", methods=["GET"])
@token_required
def get_alarm(alarm_id):
    return run_route(
        lambda conn: create_alarm_service(conn).get_alarm_by_id(
            alarm_id,
            get_current_user_id(),
        ),
        status_code_for_result,
        log_message="Alarm lookup failed",
    )


@alarm_bp.route("/<int:alarm_id>", methods=["PUT"])
@token_required
def update_alarm(alarm_id):
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_alarm_service(conn).update_alarm(
            alarm_id,
            get_current_user_id(),
            data,
        ),
        status_code_for_result,
        write=True,
        log_message="Alarm update failed",
    )


@alarm_bp.route("/<int:alarm_id>", methods=["DELETE"])
@token_required
def delete_alarm(alarm_id):
    return run_route(
        lambda conn: create_alarm_service(conn).delete_alarm(
            alarm_id,
            get_current_user_id(),
        ),
        status_code_for_result,
        write=True,
        log_message="Alarm deletion failed",
    )


@alarm_bp.route("/<int:alarm_id>/activate", methods=["PATCH"])
@token_required
def activate_alarm(alarm_id):
    return _set_alarm_active(alarm_id, True)


@alarm_bp.route("/<int:alarm_id>/deactivate", methods=["PATCH"])
@token_required
def deactivate_alarm(alarm_id):
    return _set_alarm_active(alarm_id, False)


def _set_alarm_active(alarm_id, is_active):
    action = (
        lambda service: service.activate_alarm(alarm_id, get_current_user_id())
        if is_active
        else service.deactivate_alarm(alarm_id, get_current_user_id())
    )
    return run_route(
        lambda conn: action(create_alarm_service(conn)),
        status_code_for_result,
        write=True,
        log_message="Alarm status update failed",
    )

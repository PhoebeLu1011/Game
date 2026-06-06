from flask import Blueprint, request

from factories.service_factory import create_profile_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import status_code_for_result


profile_bp = Blueprint("profile", __name__)


@profile_bp.route("/profile", methods=["GET"])
@token_required
def get_profile():
    return run_route(
        lambda conn: create_profile_service(conn).get_profile_by_user_id(
            get_current_user_id()
        ),
        status_code_for_result,
        log_message="Profile lookup failed",
    )


@profile_bp.route("/profile/story", methods=["PATCH"])
@token_required
def complete_story():
    return run_route(
        lambda conn: create_profile_service(conn).complete_story(
            get_current_user_id()
        ),
        status_code_for_result,
        write=True,
        log_message="Story completion failed",
    )


@profile_bp.route("/profile", methods=["PATCH"])
@token_required
def update_profile():
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_profile_service(conn).update_profile(
            get_current_user_id(),
            data,
        ),
        status_code_for_result,
        write=True,
        log_message="Profile update failed",
    )

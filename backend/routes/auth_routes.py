from flask import Blueprint, request

from factories.service_factory import create_auth_service
from services.token_service import get_current_user_id, token_required
from utils.route_helpers import run_route
from utils.service_results import status_code_for_result


auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_auth_service(conn).register(
            username=data.get("username"),
            email=data.get("email"),
            password=data.get("password"),
        ),
        status_code_for_result,
        write=True,
        log_message="Auth register failed",
    )


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    return run_route(
        lambda conn: create_auth_service(conn).login(
            email=data.get("email"),
            password=data.get("password"),
        ),
        status_code_for_result,
        log_message="Auth login failed",
    )


@auth_bp.route("/me", methods=["GET"])
@token_required
def get_current_session():
    return run_route(
        lambda conn: create_auth_service(conn).get_current_session(
            get_current_user_id()
        ),
        status_code_for_result,
        log_message="Auth session lookup failed",
    )

from flask import Blueprint, request, jsonify

from db import get_db_connection

from repositories.user_profile_repository import UserProfileRepository
from repositories.user_repository import UserRepository
from services.auth_service import AuthService

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}

    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    conn = get_db_connection()
    user_repo = UserRepository(conn)
    user_profile_repo = UserProfileRepository(conn)
    auth_service = AuthService(user_repo, user_profile_repo)

    result = auth_service.register(username, email, password)

    conn.close()

    status_code = 201 if result["success"] else 400
    return jsonify(result), status_code


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}

    email = data.get("email")
    password = data.get("password")

    conn = get_db_connection()
    user_repo = UserRepository(conn)
    user_profile_repo = UserProfileRepository(conn)
    auth_service = AuthService(user_repo, user_profile_repo)

    result = auth_service.login(email, password)

    conn.close()

    status_code = 200 if result["success"] else 401
    return jsonify(result), status_code

from flask import Blueprint, jsonify

from db import get_db_connection
from repositories.user_profile_repository import UserProfileRepository
from services.profile_service import ProfileService

profile_bp = Blueprint("profile", __name__)


@profile_bp.route("/<int:user_id>/profile", methods=["GET"])
def get_profile(user_id):
    conn = get_db_connection()
    user_profile_repository = UserProfileRepository(conn)
    profile_service = ProfileService(user_profile_repository)
    result = profile_service.get_profile_by_user_id(user_id)
    conn.close()

    return jsonify(result), 200


@profile_bp.route("/<int:user_id>/profile/story", methods=["PATCH"])
def complete_story(user_id):
    conn = get_db_connection()
    user_profile_repository = UserProfileRepository(conn)
    profile_service = ProfileService(user_profile_repository)
    result = profile_service.complete_story(user_id)
    conn.close()

    return jsonify(result), 200

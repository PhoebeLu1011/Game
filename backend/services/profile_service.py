from serializers import serialize_profile, serialize_user
from utils.service_results import ErrorCode, failure


class ProfileService:
    def __init__(self, user_repository, user_profile_repository):
        self.user_repository = user_repository
        self.user_profile_repository = user_profile_repository

    def get_profile_by_user_id(self, user_id):
        user = self.user_repository.find_by_id(user_id)

        if user is None:
            return failure(ErrorCode.NOT_FOUND, "User not found")

        profile = self.user_profile_repository.find_by_user_id(user_id)

        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        return {
            "success": True,
            "profile": serialize_profile(profile),
        }

    def complete_story(self, user_id):
        user = self.user_repository.find_by_id(user_id)

        if user is None:
            return failure(ErrorCode.NOT_FOUND, "User not found")

        profile = self.user_profile_repository.find_by_user_id(user_id)

        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        profile = self.user_profile_repository.mark_story_seen(user_id)

        if profile is None:
            return failure(ErrorCode.CONFLICT, "Failed to update story status")

        return {
            "success": True,
            "message": "Story completed successfully",
            "profile": serialize_profile(profile),
        }

    def update_profile(self, user_id, data):
        if not isinstance(data, dict) or not isinstance(data.get("username"), str):
            return failure(ErrorCode.VALIDATION_ERROR, "Username must be a string")

        username = data["username"].strip()

        if not username:
            return failure(ErrorCode.VALIDATION_ERROR, "Username is required")

        if len(username) > 50:
            return failure(
                ErrorCode.VALIDATION_ERROR,
                "Username must be at most 50 characters",
            )

        user = self.user_repository.find_by_id(user_id)
        if user is None:
            return failure(ErrorCode.NOT_FOUND, "User not found")

        profile = self.user_profile_repository.find_by_user_id(user_id)
        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        updated_user = self.user_repository.update_username(user_id, username)
        if updated_user is None:
            return failure(ErrorCode.CONFLICT, "Failed to update profile")

        return {
            "success": True,
            "message": "Profile updated successfully",
            "user": serialize_user(updated_user),
            "profile": serialize_profile(profile),
        }

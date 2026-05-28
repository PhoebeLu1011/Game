class ProfileService:
    def __init__(self, user_profile_repository):
        self.user_profile_repository = user_profile_repository

    def _profile_to_dict(self, profile):
        return {
            "id": profile.id,
            "user_id": profile.user_id,
            "exp": profile.exp,
            "level": profile.level,
            "streak_count": profile.streak_count,
            "current_difficulty": profile.current_difficulty,
            "has_seen_story": profile.has_seen_story,
            "updated_at": profile.updated_at.isoformat() if profile.updated_at else None
        }

    def get_profile_by_user_id(self, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)

        if profile is None:
            profile = self.user_profile_repository.create_for_user(user_id)

        return {
            "success": True,
            "profile": self._profile_to_dict(profile)
        }

    def complete_story(self, user_id):
        profile = self.user_profile_repository.find_by_user_id(user_id)

        if profile is None:
            self.user_profile_repository.create_for_user(user_id)

        profile = self.user_profile_repository.mark_story_seen(user_id)

        return {
            "success": True,
            "message": "Story completed successfully",
            "profile": self._profile_to_dict(profile)
        }

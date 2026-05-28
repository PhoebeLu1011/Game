# backend/services/auth_service.py
from werkzeug.security import generate_password_hash, check_password_hash

class AuthService:
    def __init__(self, user_repo, user_profile_repo):
        self.user_repo = user_repo
        self.user_profile_repo = user_profile_repo

    def _user_to_dict(self, user):
        return {
            "id": user.id,
            "username": user.username,
            "email": user.email
        }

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

    def _get_or_create_profile(self, user_id):
        profile = self.user_profile_repo.find_by_user_id(user_id)

        if profile is None:
            profile = self.user_profile_repo.create_for_user(user_id)

        return profile

    def register(self, username: str, email: str, password: str):
        existing_user = self.user_repo.find_by_email(email)

        if existing_user:
            return {
                "success": False,
                "message": "Email already exists"
            }

        password_hash = generate_password_hash(password)

        new_user = self.user_repo.create(
            username=username,
            email=email,
            password_hash=password_hash
        )

        profile = self.user_profile_repo.create_for_user(new_user.id)

        return {
            "success": True,
            "message": "Register success",
            "user": self._user_to_dict(new_user),
            "profile": self._profile_to_dict(profile)
        }

    def login(self, email: str, password: str):
        user = self.user_repo.find_by_email(email)

        if user is None:
            return {
                "success": False,
                "message": "Invalid email or password"
            }

        if not check_password_hash(user.password_hash, password):
            return {
                "success": False,
                "message": "Invalid email or password"
            }

        return {
            "success": True,
            "message": "Login success",
            "user": self._user_to_dict(user),
            "profile": self._profile_to_dict(self._get_or_create_profile(user.id))
        }

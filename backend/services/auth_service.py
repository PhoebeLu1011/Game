import re
from werkzeug.security import generate_password_hash, check_password_hash
from serializers import serialize_profile, serialize_user
from services.token_service import create_access_token
from utils.service_results import ErrorCode, failure

class AuthService:
    def __init__(self, user_repo, user_profile_repo):
        self.user_repo = user_repo
        self.user_profile_repo = user_profile_repo

    def _validate_email(self, email: str) -> bool:
        return bool(re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email))

    def register(self, username: str, email: str, password: str):
        username = (username or "").strip()
        email = (email or "").strip().lower()
        password = password or ""

        if not username or not email or not password:
            return failure(
                ErrorCode.VALIDATION_ERROR,
                "Username, email and password are required",
            )

        if not self._validate_email(email):
            return failure(ErrorCode.VALIDATION_ERROR, "Invalid email format")

        if len(password) < 6:
            return failure(
                ErrorCode.VALIDATION_ERROR,
                "Password must be at least 6 characters",
            )

        existing_user = self.user_repo.find_by_email(email)

        if existing_user:
            return failure(ErrorCode.CONFLICT, "Email already exists")

        password_hash = generate_password_hash(password)
        new_user = self.user_repo.create(
            username=username,
            email=email,
            password_hash=password_hash,
        )
        profile = self.user_profile_repo.create_for_user(new_user.id)
        return {
            "success": True,
            "message": "Register success",
            "user": serialize_user(new_user),
            "profile": serialize_profile(profile),
            "access_token": create_access_token(new_user.id),
        }

    def login(self, email: str, password: str):
        email = (email or "").strip().lower()
        password = password or ""

        if not email or not password:
            return failure(
                ErrorCode.VALIDATION_ERROR,
                "Email and password are required",
            )

        user = self.user_repo.find_by_email(email)

        if user is None:
            return failure(ErrorCode.UNAUTHORIZED, "Invalid email or password")

        if not check_password_hash(user.password_hash, password):
            return failure(ErrorCode.UNAUTHORIZED, "Invalid email or password")

        profile = self.user_profile_repo.find_by_user_id(user.id)

        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        return {
            "success": True,
            "message": "Login success",
            "user": serialize_user(user),
            "profile": serialize_profile(profile),
            "access_token": create_access_token(user.id),
        }

    def get_current_session(self, user_id):
        user = self.user_repo.find_by_id(user_id)

        if user is None:
            return failure(ErrorCode.NOT_FOUND, "User not found")

        profile = self.user_profile_repo.find_by_user_id(user_id)

        if profile is None:
            return failure(ErrorCode.NOT_FOUND, "User profile not found")

        return {
            "success": True,
            "user": serialize_user(user),
            "profile": serialize_profile(profile),
        }

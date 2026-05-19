# backend/services/auth_service.py
from werkzeug.security import generate_password_hash, check_password_hash

class AuthService:
    def __init__(self, user_repo):
        self.user_repo = user_repo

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

        return {
            "success": True,
            "message": "Register success",
            "user": {
                "id": new_user.id,
                "username": new_user.username,
                "email": new_user.email
            }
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
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email
            }
        }
import os
from functools import wraps

from flask import g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from dotenv import load_dotenv
from utils.service_results import ErrorCode, failure


TOKEN_SALT = "alarm-clock-auth"
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

load_dotenv()


def _serializer():
    secret_key = os.getenv("SECRET_KEY")
    if not secret_key:
        raise RuntimeError("SECRET_KEY is required")
    return URLSafeTimedSerializer(secret_key, salt=TOKEN_SALT)


def create_access_token(user_id):
    return _serializer().dumps({"user_id": int(user_id)})


def token_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        authorization = request.headers.get("Authorization", "")

        if not authorization.startswith("Bearer "):
            return jsonify(failure(
                ErrorCode.UNAUTHORIZED,
                "Authorization bearer token is required",
            )), 401

        token = authorization.removeprefix("Bearer ").strip()

        try:
            payload = _serializer().loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
            g.current_user_id = int(payload["user_id"])
        except SignatureExpired:
            return jsonify(failure(ErrorCode.UNAUTHORIZED, "Token expired")), 401
        except (BadSignature, KeyError, TypeError, ValueError):
            return jsonify(failure(ErrorCode.UNAUTHORIZED, "Invalid token")), 401

        return view(*args, **kwargs)

    return wrapped


def get_current_user_id():
    return g.current_user_id

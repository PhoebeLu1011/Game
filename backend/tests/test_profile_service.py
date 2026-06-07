import unittest
from types import SimpleNamespace

from services.profile_service import ProfileService


class FakeUserRepository:
    def __init__(self, user):
        self.conn = None
        self.user = user

    def find_by_id(self, user_id):
        return self.user if self.user and self.user.id == user_id else None

    def update_username(self, user_id, username):
        if self.user is None or self.user.id != user_id:
            return None
        self.user.username = username
        return self.user


class FakeUserProfileRepository:
    def __init__(self, profile):
        self.profile = profile

    def find_by_user_id(self, user_id):
        return self.profile if self.profile and self.profile.user_id == user_id else None


class ProfileServiceTest(unittest.TestCase):
    def setUp(self):
        self.user = SimpleNamespace(id=1, username="Old Name", email="user@example.com")
        self.profile = SimpleNamespace(
            id=1,
            user_id=1,
            exp=0,
            level=1,
            streak_count=0,
            current_difficulty=3,
            has_seen_story=True,
            last_success_date=None,
            updated_at=None,
        )
        self.service = ProfileService(
            FakeUserRepository(self.user),
            FakeUserProfileRepository(self.profile),
        )

    def test_update_profile_changes_username_only(self):
        result = self.service.update_profile(1, {"username": "New Name", "exp": 999})

        self.assertTrue(result["success"])
        self.assertEqual(result["user"]["username"], "New Name")
        self.assertEqual(result["profile"]["exp"], 0)

    def test_update_profile_rejects_blank_username(self):
        result = self.service.update_profile(1, {"username": "   "})

        self.assertFalse(result["success"])
        self.assertEqual(result["message"], "Username is required")

    def test_update_profile_rejects_non_string_username(self):
        result = self.service.update_profile(1, {"username": 123})

        self.assertFalse(result["success"])
        self.assertEqual(result["message"], "Username must be a string")

    def test_update_profile_rejects_long_username(self):
        result = self.service.update_profile(1, {"username": "a" * 51})

        self.assertFalse(result["success"])
        self.assertEqual(result["message"], "Username must be at most 50 characters")


if __name__ == "__main__":
    unittest.main()

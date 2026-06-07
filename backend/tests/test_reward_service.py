import unittest

from services.reward_service import RewardService


class RewardServiceTest(unittest.TestCase):
    def test_level_thresholds(self):
        self.assertEqual(RewardService.calculate_level(0), 1)
        self.assertEqual(RewardService.calculate_level(2), 2)
        self.assertEqual(RewardService.calculate_level(5), 3)
        self.assertEqual(RewardService.calculate_level(137), 15)

    def test_success_difficulty(self):
        self.assertEqual(RewardService.success_difficulty(1), 3)
        self.assertEqual(RewardService.success_difficulty(3), 2)
        self.assertEqual(RewardService.success_difficulty(7), 1)

    def test_failure_difficulty(self):
        self.assertEqual(RewardService.failure_difficulty(1), 3)
        self.assertEqual(RewardService.failure_difficulty(3), 4)
        self.assertEqual(RewardService.failure_difficulty(4), 5)
        self.assertEqual(RewardService.failure_difficulty(5), 5)


if __name__ == "__main__":
    unittest.main()

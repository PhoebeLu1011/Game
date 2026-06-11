from repositories.alarm_event_repository import AlarmEventRepository
from repositories.alarm_repository import AlarmRepository
from repositories.alarm_sound_repository import AlarmSoundRepository
from repositories.daily_wake_result_repository import DailyWakeResultRepository
from repositories.game_record_repository import GameRecordRepository
from repositories.maze_game_repository import MazeGameRepository
from repositories.memory_card_game_repository import MemoryCardGameRepository
from repositories.user_repository import UserRepository
from repositories.user_profile_repository import UserProfileRepository
from services.alarm_event_service import AlarmEventService
from services.alarm_service import AlarmService
from services.alarm_sound_access_policy import AlarmSoundAccessPolicy
from services.alarm_sound_service import AlarmSoundService
from services.auth_service import AuthService
from services.game_service import GameService
from services.profile_service import ProfileService
from services.reward_service import RewardService


def create_auth_service(conn) -> AuthService:
    user_repository = UserRepository(conn)
    user_profile_repository = UserProfileRepository(conn)

    return AuthService(
        user_repo=user_repository,
        user_profile_repo=user_profile_repository,
    )


def create_profile_service(conn) -> ProfileService:
    return ProfileService(UserRepository(conn), UserProfileRepository(conn))


def create_alarm_service(conn) -> AlarmService:
    alarm_sound_repository = AlarmSoundRepository(conn)
    return AlarmService(
        AlarmRepository(conn),
        AlarmSoundAccessPolicy(
            alarm_sound_repository,
            UserProfileRepository(conn),
        ),
    )


def create_alarm_sound_service(conn) -> AlarmSoundService:
    alarm_sound_repository = AlarmSoundRepository(conn)
    return AlarmSoundService(
        alarm_sound_repository,
        AlarmSoundAccessPolicy(
            alarm_sound_repository,
            UserProfileRepository(conn),
        ),
    )


def create_reward_service(conn) -> RewardService:
    return RewardService(
        UserProfileRepository(conn),
        DailyWakeResultRepository(conn),
    )


def create_alarm_event_service(conn) -> AlarmEventService:
    return AlarmEventService(
        AlarmRepository(conn),
        AlarmEventRepository(conn),
        create_reward_service(conn),
    )


def create_game_service(conn) -> GameService:
    profile_repository = UserProfileRepository(conn)
    reward_service = RewardService(
        profile_repository,
        DailyWakeResultRepository(conn),
    )
    return GameService(
        AlarmEventRepository(conn),
        GameRecordRepository(conn),
        profile_repository,
        MemoryCardGameRepository(conn),
        MazeGameRepository(conn),
        reward_service,
    )

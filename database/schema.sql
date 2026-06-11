-- Authoritative schema for a brand-new database.
-- Existing migration files are historical and must not be run after this file.
SET TIME ZONE 'Asia/Taipei';

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,

    exp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    streak_count INTEGER NOT NULL DEFAULT 0,
    current_difficulty INTEGER NOT NULL DEFAULT 3,
    has_seen_story BOOLEAN NOT NULL DEFAULT FALSE,
    last_success_date DATE,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_profiles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT user_profiles_user_id_unique UNIQUE (user_id),

    CHECK (exp >= 0),
    CHECK (level >= 1 AND level <= 15),
    CHECK (streak_count >= 0),
    CHECK (current_difficulty BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS alarm_sounds (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    unlock_level INTEGER NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT alarm_sounds_file_name_unique UNIQUE (file_name),
    CONSTRAINT alarm_sounds_unlock_level_unique UNIQUE (unlock_level),

    CHECK (unlock_level BETWEEN 1 AND 15)
);

CREATE TABLE IF NOT EXISTS alarms (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alarm_sound_id INTEGER NOT NULL REFERENCES alarm_sounds(id),

    alarm_time TIME NOT NULL,
    label VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Business rule:
-- A user may create many alarms, but only one alarm can be active at a time.
-- This partial unique index allows many inactive alarms per user,
-- while preventing more than one active alarm for the same user.
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_alarm_per_user
ON alarms (user_id)
WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS alarm_events (
    id SERIAL PRIMARY KEY,
    alarm_id INTEGER NOT NULL REFERENCES alarms(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alarm_sound_id INTEGER NOT NULL REFERENCES alarm_sounds(id),

    triggered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'triggered',
    snooze_count INTEGER NOT NULL DEFAULT 0,
    monster_hp INTEGER NOT NULL DEFAULT 10,
    max_monster_hp INTEGER NOT NULL DEFAULT 10,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    wake_again_at TIMESTAMP,
    completed_at TIMESTAMP,
    ring_started_at TIMESTAMP,
    ring_deadline_at TIMESTAMP,
    trigger_date DATE NOT NULL DEFAULT CURRENT_DATE,

    CHECK (status IN ('triggered', 'in_game', 'snoozed', 'completed', 'failed')),
    CHECK (snooze_count >= 0),
    CHECK (monster_hp >= 0),
    CHECK (max_monster_hp > 0),
    CHECK (failed_attempts >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_alarm_event_per_day
ON alarm_events (alarm_id, trigger_date);

CREATE INDEX IF NOT EXISTS idx_user_active_alarm_time
ON alarms (user_id, alarm_time)
WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_alarm_events_user_id
ON alarm_events (user_id);

CREATE INDEX IF NOT EXISTS idx_alarm_events_user_status
ON alarm_events (user_id, status);

CREATE TABLE IF NOT EXISTS daily_wake_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alarm_event_id INTEGER NOT NULL UNIQUE REFERENCES alarm_events(id) ON DELETE CASCADE,
    result_date DATE NOT NULL,
    is_success BOOLEAN NOT NULL,
    exp_gained INTEGER NOT NULL DEFAULT 0,
    level_before INTEGER NOT NULL,
    level_after INTEGER NOT NULL,
    streak_before INTEGER NOT NULL,
    streak_after INTEGER NOT NULL,
    difficulty_before INTEGER NOT NULL,
    difficulty_after INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (user_id, result_date),
    CHECK (exp_gained >= 0),
    CHECK (level_before BETWEEN 1 AND 15),
    CHECK (level_after BETWEEN 1 AND 15),
    CHECK (streak_before >= 0),
    CHECK (streak_after >= 0),
    CHECK (difficulty_before BETWEEN 1 AND 5),
    CHECK (difficulty_after BETWEEN 1 AND 5)
);

CREATE INDEX IF NOT EXISTS idx_daily_wake_results_user_id
ON daily_wake_results (user_id);

CREATE TABLE IF NOT EXISTS game_records (
    id SERIAL PRIMARY KEY,
    alarm_event_id INTEGER NOT NULL REFERENCES alarm_events(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    game_type VARCHAR(30) NOT NULL,
    difficulty INTEGER NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    is_success BOOLEAN NOT NULL DEFAULT FALSE,
    damage INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,

    CHECK (game_type IN ('echo', 'memory_card')),
    CHECK (difficulty BETWEEN 1 AND 5),
    CHECK (score >= 0),
    CHECK (attempts >= 0),
    CHECK (damage >= 0)
);

CREATE INDEX IF NOT EXISTS idx_game_records_alarm_event_id
ON game_records (alarm_event_id);

CREATE INDEX IF NOT EXISTS idx_game_records_user_id
ON game_records (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS unique_open_game_per_alarm_event
ON game_records (alarm_event_id)
WHERE completed_at IS NULL;

CREATE TABLE IF NOT EXISTS memory_card_games (
    id SERIAL PRIMARY KEY,
    game_record_id INTEGER NOT NULL UNIQUE REFERENCES game_records(id) ON DELETE CASCADE,

    difficulty INTEGER NOT NULL,
    rows INTEGER NOT NULL,
    cols INTEGER NOT NULL,
    pair_count INTEGER NOT NULL,
    trap_count INTEGER NOT NULL,
    time_limit INTEGER NOT NULL,
    cards JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (difficulty >= 1 AND difficulty <= 5),
    CHECK (rows > 0),
    CHECK (cols > 0),
    CHECK (pair_count > 0),
    CHECK (trap_count >= 0),
    CHECK (time_limit > 0)
);

CREATE TABLE IF NOT EXISTS maze_games (
    id SERIAL PRIMARY KEY,
    game_record_id INTEGER NOT NULL UNIQUE REFERENCES game_records(id) ON DELETE CASCADE,

    maze_type VARCHAR(20) NOT NULL,
    difficulty INTEGER NOT NULL,
    rows INTEGER NOT NULL,
    cols INTEGER NOT NULL,
    start_row INTEGER NOT NULL,
    start_col INTEGER NOT NULL,
    exit_row INTEGER NOT NULL,
    exit_col INTEGER NOT NULL,
    grid JSONB NOT NULL,
    echo_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    visible_radius INTEGER,
    time_limit INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (maze_type IN ('normal', 'echo')),
    CHECK (difficulty >= 1 AND difficulty <= 5),
    CHECK (rows > 0),
    CHECK (cols > 0),
    CHECK (start_row >= 0),
    CHECK (start_col >= 0),
    CHECK (exit_row >= 0),
    CHECK (exit_col >= 0),
    CHECK (visible_radius IS NULL OR visible_radius > 0),
    CHECK (time_limit > 0)
);

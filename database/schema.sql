CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    exp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    streak_count INTEGER NOT NULL DEFAULT 0,
    current_difficulty INTEGER NOT NULL DEFAULT 1,
    has_seen_story BOOLEAN NOT NULL DEFAULT FALSE,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (exp >= 0),
    CHECK (level >= 1 AND level <= 15),
    CHECK (streak_count >= 0),
    CHECK (current_difficulty >= 1)
);

CREATE TABLE IF NOT EXISTS alarms (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    alarm_time TIME NOT NULL,
    label VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,

    repeat_type VARCHAR(20) NOT NULL DEFAULT 'once',
    repeat_days INTEGER[],

    alarm_date DATE,
    repeat_until DATE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (repeat_type IN ('once', 'daily', 'weekly')),

    CHECK (
        (repeat_type = 'once' AND alarm_date IS NOT NULL AND repeat_days IS NULL)
        OR
        (repeat_type = 'daily' AND alarm_date IS NULL AND repeat_days IS NULL)
        OR
        (repeat_type = 'weekly' AND alarm_date IS NULL AND repeat_days IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_active_alarm_per_user
ON alarms (user_id)
WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS alarm_events (
    id SERIAL PRIMARY KEY,
    alarm_id INTEGER NOT NULL REFERENCES alarms(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'triggered',
    snooze_count INTEGER NOT NULL DEFAULT 0,
    monster_hp INTEGER NOT NULL DEFAULT 10,
    max_monster_hp INTEGER NOT NULL DEFAULT 10,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    wake_again_at TIMESTAMP,
    completed_at TIMESTAMP,

    CHECK (status IN ('triggered', 'in_game', 'snoozed', 'completed', 'failed')),
    CHECK (snooze_count >= 0),
    CHECK (monster_hp >= 0),
    CHECK (max_monster_hp > 0),
    CHECK (failed_attempts >= 0)
);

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
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,

    CHECK (game_type IN ('echo', 'memory_card')),
    CHECK (difficulty >= 1),
    CHECK (score >= 0),
    CHECK (attempts >= 0),
    CHECK (damage >= 0)
);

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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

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

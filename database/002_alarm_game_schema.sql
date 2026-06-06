-- Historical migration for existing databases only.
-- Do not run after the authoritative schema.sql on a brand-new database.

CREATE TABLE IF NOT EXISTS alarms (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alarm_time TIME NOT NULL,
    label VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One user can create many alarms, but only one can be active at a time.
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_alarm_per_user
ON alarms(user_id)
WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS alarm_events (
    id SERIAL PRIMARY KEY,
    alarm_id INTEGER NOT NULL REFERENCES alarms(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    triggered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'triggered',
    snooze_count INTEGER NOT NULL DEFAULT 0,
    monster_hp INTEGER NOT NULL DEFAULT 10,
    max_monster_hp INTEGER NOT NULL DEFAULT 10,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    wake_again_at TIMESTAMP,
    completed_at TIMESTAMP,
    ring_started_at TIMESTAMP,
    ring_deadline_at TIMESTAMP,
    trigger_date DATE NOT NULL DEFAULT CURRENT_DATE,

    CONSTRAINT alarm_events_status_check
        CHECK (status IN ('triggered', 'in_game', 'completed', 'failed', 'snoozed'))
);

CREATE TABLE IF NOT EXISTS game_records (
    id SERIAL PRIMARY KEY,
    alarm_event_id INTEGER NOT NULL REFERENCES alarm_events(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game_type VARCHAR(30) NOT NULL,
    difficulty INTEGER NOT NULL DEFAULT 1,
    score INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    is_success BOOLEAN NOT NULL DEFAULT FALSE,
    damage INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,

    CONSTRAINT game_records_game_type_check
        CHECK (game_type IN ('memory_card', 'echo')),
    CONSTRAINT game_records_difficulty_check
        CHECK (difficulty BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS memory_card_games (
    id SERIAL PRIMARY KEY,
    game_record_id INTEGER NOT NULL UNIQUE REFERENCES game_records(id) ON DELETE CASCADE,
    difficulty INTEGER NOT NULL,
    rows INTEGER NOT NULL,
    cols INTEGER NOT NULL,
    pair_count INTEGER NOT NULL,
    trap_count INTEGER NOT NULL DEFAULT 0,
    time_limit INTEGER NOT NULL,
    cards JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS maze_games (
    id SERIAL PRIMARY KEY,
    game_record_id INTEGER NOT NULL UNIQUE REFERENCES game_records(id) ON DELETE CASCADE,
    maze_type VARCHAR(30) NOT NULL,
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
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alarms_user_id ON alarms(user_id);
CREATE INDEX IF NOT EXISTS idx_alarm_events_user_id ON alarm_events(user_id);
CREATE INDEX IF NOT EXISTS idx_game_records_alarm_event_id ON game_records(alarm_event_id);
CREATE INDEX IF NOT EXISTS idx_game_records_user_id ON game_records(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_alarm_event_per_day ON alarm_events(alarm_id, trigger_date);
CREATE INDEX IF NOT EXISTS idx_user_active_alarm_time ON alarms(user_id, alarm_time) WHERE is_active = TRUE;

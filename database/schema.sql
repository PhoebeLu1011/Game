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

-- Historical migration for existing databases only.
-- Do not run after the authoritative schema.sql on a brand-new database.
-- Simplify alarms to daily-only and add atomic daily reward settlement.

ALTER TABLE alarms
    DROP COLUMN IF EXISTS repeat_type CASCADE,
    DROP COLUMN IF EXISTS repeat_days CASCADE,
    DROP COLUMN IF EXISTS alarm_date CASCADE,
    DROP COLUMN IF EXISTS repeat_until CASCADE;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS last_success_date DATE,
    ALTER COLUMN current_difficulty SET DEFAULT 3;

UPDATE user_profiles
SET current_difficulty = 3
WHERE current_difficulty < 1
   OR current_difficulty > 5
   OR (current_difficulty = 1 AND exp = 0 AND streak_count = 0);

CREATE TABLE IF NOT EXISTS daily_wake_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alarm_event_id INTEGER NOT NULL REFERENCES alarm_events(id) ON DELETE CASCADE,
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
    UNIQUE (alarm_event_id),
    CHECK (exp_gained >= 0),
    CHECK (level_before BETWEEN 1 AND 15),
    CHECK (level_after BETWEEN 1 AND 15),
    CHECK (streak_before >= 0),
    CHECK (streak_after >= 0),
    CHECK (difficulty_before BETWEEN 1 AND 5),
    CHECK (difficulty_after BETWEEN 1 AND 5)
);

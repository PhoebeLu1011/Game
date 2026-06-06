-- Historical demo schema only.
-- Do not run after the authoritative schema.sql on a brand-new database.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    exp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    streak_count INTEGER NOT NULL DEFAULT 0,
    current_difficulty INTEGER NOT NULL DEFAULT 3,
    has_seen_story BOOLEAN NOT NULL DEFAULT FALSE,
    last_success_date DATE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (id, username, email, password_hash)
VALUES (1, 'testuser', 'test@example.com', 'fake_hashed_password')
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_profiles (user_id, exp, level, streak_count, current_difficulty)
VALUES (1, 0, 1, 0, 3)
ON CONFLICT (user_id) DO NOTHING;

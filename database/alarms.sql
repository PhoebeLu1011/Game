CREATE TABLE alarms (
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
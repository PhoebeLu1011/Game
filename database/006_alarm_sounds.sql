BEGIN;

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

INSERT INTO alarm_sounds (name, file_name, unlock_level)
VALUES
    ('Awakening Signal I', 'level-01.mp3', 1),
    ('Awakening Signal II', 'level-02.mp3', 2),
    ('Awakening Signal III', 'level-03.mp3', 4),
    ('Awakening Signal IV', 'level-04.mp3', 7),
    ('Awakening Signal V', 'level-05.mp3', 9),
    ('Awakening Signal VI', 'level-06.mp3', 12),
    ('Awakening Signal VII', 'level-07.mp3', 14)
ON CONFLICT (file_name) DO UPDATE
SET name = EXCLUDED.name,
    unlock_level = EXCLUDED.unlock_level,
    is_active = TRUE;

ALTER TABLE alarms
ADD COLUMN IF NOT EXISTS alarm_sound_id INTEGER;

UPDATE alarms
SET alarm_sound_id = (
    SELECT id
    FROM alarm_sounds
    WHERE unlock_level = 1
)
WHERE alarm_sound_id IS NULL;

ALTER TABLE alarms
ALTER COLUMN alarm_sound_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'alarms_alarm_sound_id_fkey'
    ) THEN
        ALTER TABLE alarms
        ADD CONSTRAINT alarms_alarm_sound_id_fkey
        FOREIGN KEY (alarm_sound_id) REFERENCES alarm_sounds(id);
    END IF;
END
$$;

COMMIT;

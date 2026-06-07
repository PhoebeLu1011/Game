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

-- Create users through the register API so password hashes are valid.

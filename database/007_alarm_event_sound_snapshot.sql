BEGIN;

ALTER TABLE alarm_events
ADD COLUMN IF NOT EXISTS alarm_sound_id INTEGER;

UPDATE alarm_events AS event
SET alarm_sound_id = alarm.alarm_sound_id
FROM alarms AS alarm
WHERE event.alarm_id = alarm.id
  AND event.alarm_sound_id IS NULL;

ALTER TABLE alarm_events
ALTER COLUMN alarm_sound_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'alarm_events_alarm_sound_id_fkey'
    ) THEN
        ALTER TABLE alarm_events
        ADD CONSTRAINT alarm_events_alarm_sound_id_fkey
        FOREIGN KEY (alarm_sound_id) REFERENCES alarm_sounds(id);
    END IF;
END
$$;

COMMIT;

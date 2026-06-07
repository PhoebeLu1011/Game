-- Historical migration for existing databases only.
-- Do not run after the authoritative schema.sql on a brand-new database.
-- Core ringing flow: server-owned countdowns and one event per alarm per day.

ALTER TABLE alarm_events
    ADD COLUMN IF NOT EXISTS ring_started_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS ring_deadline_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS trigger_date DATE;

UPDATE alarm_events
SET
    ring_started_at = COALESCE(ring_started_at, triggered_at),
    ring_deadline_at = COALESCE(ring_deadline_at, triggered_at + INTERVAL '30 seconds'),
    trigger_date = COALESCE(trigger_date, triggered_at::date);

ALTER TABLE alarm_events
    ALTER COLUMN trigger_date SET DEFAULT CURRENT_DATE,
    ALTER COLUMN trigger_date SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_alarm_event_per_day
ON alarm_events (alarm_id, trigger_date);

CREATE INDEX IF NOT EXISTS idx_user_active_alarm_time
ON alarms (user_id, alarm_time)
WHERE is_active = TRUE;

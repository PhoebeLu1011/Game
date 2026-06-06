-- Historical/optional migration for existing databases only.
-- Brand-new databases receive this through schema.sql and backend sessions.
ALTER DATABASE wakeup_quest SET timezone TO 'Asia/Taipei';

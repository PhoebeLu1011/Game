# Database Setup

## Brand-New Database

`schema.sql` is the authoritative database definition.

For a new database, run only:

```text
schema.sql
seed.sql
```

Docker Compose does this automatically when creating a new `postgres_data`
volume.

Do not run `001`, `002`, `003`, `004`, or `005` after `schema.sql`. Those files
are historical migrations or demo setup files for older database states.

For an existing database created before alarm sounds were added, run
`006_alarm_sounds.sql` once. It preserves existing alarms and assigns the
level-1 sound to them.

After `006_alarm_sounds.sql`, run `007_alarm_event_sound_snapshot.sql` once.
It preserves the sound selected when each alarm event is triggered.

The default project timezone is `Asia/Taipei`. Docker and backend database
connections both configure PostgreSQL sessions to use this timezone.

`seed.sql` registers the seven protected alarm audio files in
`backend/audio/alarms`. They unlock at levels `1`, `2`, `4`, `7`, `9`, `12`,
and `14`.

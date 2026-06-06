# Frontend Models

This folder contains shared TypeScript types for API data, form values, and page state.

Import types from `src/models` instead of importing individual files directly:

```ts
import type { Alarm, AuthState, EchoGameState, UserSession } from './models'
```

## Type Categories

### API models

Types that mirror backend JSON responses.

- `User`
- `UserProfile`
- `Alarm`
- `AlarmEvent`
- `GameRecord`
- `AlarmSound`

### Form values

Types used by frontend forms. These may contain fields that are not sent to the backend.

- `RegisterFormValues`
- `AlarmFormValues`

For example, `RegisterFormValues` includes `confirmPassword`, but `RegisterPayload` only sends `username`, `email`, and `password`.

### Payloads

Types used when sending request bodies or query parameters to the backend.

- `RegisterPayload`
- `LoginPayload`
- `CreateAlarmPayload`
- `UpdateAlarmPayload`
- `GetUserAlarmsParams`
- `TriggerAlarmPayload`
- `StartGamePayload`
- `SubmitChallengePayload`
- `CompleteStoryPayload`

### Responses

Types used for API responses.

- `AuthResponse`
- `UserProfileResponse`
- `AlarmResponse`
- `AlarmListResponse`
- `TriggerAlarmResponse`
- `StartGameResponse`
- `SubmitChallengeResponse`
- `AlarmSoundListResponse`
- `ApiSuccessResponse`
- `ApiErrorResponse`

### Frontend state

Types used only by frontend UI/state management.

- `AuthState`
- `UserSession`
- `EchoGameState`
- `MemoryCardGameState`
- `BattleResult`
- `RewardSummary`

## Files

### `api.ts`

Shared generic API response shapes.

- `ApiSuccessResponse`: success response with optional `message`.
- `ApiErrorResponse`: failure response with required `message`.

Use these for simple endpoints. Feature-specific response types can still be used when the endpoint returns domain data.

### `user.ts`

Authentication and account identity types.

- `User`: public user data returned to the frontend. It does not include `password_hash`.
- `RegisterPayload`: data sent to register.
- `RegisterFormValues`: register form state, including `confirmPassword`.
- `LoginPayload`: data sent to login.
- `AuthResponse`: login/register response.

Auth success returns both `user` and `profile`, so the app can decide whether to show the story page or main page immediately after login.

### `userProfile.ts`

User gameplay/profile state.

- `UserProfile`: exp, level, streak, current difficulty, and story progress.
- `has_seen_story`: controls whether the user should see the story page after login.
- `CompleteStoryPayload`: payload shape for marking the story as completed.
- `UpdateProfilePayload`: editable profile fields; currently only `username`.
- `UserProfileResponse`: response for profile APIs.
- `UpdateProfileResponse`: updated public user data and gameplay profile.

`UserProfile` stores app progress. Account identity stays in `User`.

### `level.ts`

Frontend-safe level display types.

- `UserLevel`: allowed level values from 1 to 15.
- `MAX_LEVEL`: max display level.

Exp gain and level-up rules should be calculated by the backend, not the frontend.

### `session.ts`

Frontend auth/session state.

- `UserSession`: a logged-in user's `user + profile`.
- `AuthState`: state for auth context/store, including loading and error message.

Use `UserSession` when the app requires both account data and profile progress.

### `alarm.ts`

Alarm settings and alarm API types.

- `Alarm`: alarm setting returned from the backend.
- `RepeatType`: `once`, `daily`, or `weekly`.
- `Weekday`: weekday values from `0` to `6`.
- `CreateAlarmPayload`: union of once/daily/weekly payloads.
- `UpdateAlarmPayload`: update payload without `user_id`.
- `AlarmFormValues`: frontend form state for alarm editing.

The backend currently supports one active alarm per user. Other alarms can exist but should have `is_active = false`.

### `alarmEvent.ts`

One triggered alarm battle session.

`Alarm` is the saved alarm setting. `AlarmEvent` is one actual alarm trigger and monster battle.

- `AlarmEventStatus`: `triggered`, `in_game`, `snoozed`, `completed`, or `failed`.
- `AlarmEvent`: event state, monster HP, failed attempts, snooze timing, and completion time.
- `TriggerAlarmPayload`: starts an alarm event from an alarm.
- `SubmitChallengePayload`: submits a challenge result.

`AlarmEvent` references alarm settings with `alarm_id` and optional `alarm?: Alarm`. It does not extend `Alarm`.

Echo maze submissions include `move_path`. The backend replays every direction
from the stored maze start position and rejects paths that leave the grid,
cross walls, or do not match the submitted final position.

### `gameRecord.ts`

A single game challenge record.

- `GameType`: `echo` or `memory_card`.
- `GameRecord`: one played challenge, including score, attempts, success, damage, and timestamps.
- `StartGamePayload`: starts a game for an alarm event.
- `StartGameResponse`: response after creating a game record.

Use `GameRecord` for backend-persisted game results.

### `gameState.ts`

Frontend-only game page state and result summaries.

- `EchoGameState`: state for the echo maze game.
- `MazePosition`, `MazeCell`, `MazeCellType`, `EchoHint`: echo maze helper types.
- `MemoryCardGameState`: state for the memory card game.
- `GameResult`: local result summary for a completed challenge.
- `RewardSummary`: exp and level changes after a completed battle.
- `BattleResult`: data for the result page.

Use these for UI state. Persisted challenge records should use `GameRecord`.

### `alarmSound.ts`

Alarm sound unlock data.

- `AlarmSound`: sound metadata, required unlock level, and current unlock state.
- `AlarmSoundListResponse`: response for sound list APIs.

Sound unlock logic should be determined by backend profile/level data.
Protected audio is available from `/api/alarm-sounds/:id/audio` after backend
authentication and unlock validation.

### `index.ts`

Central export file for all shared model types.

Prefer importing from this file:

```ts
import type { UserProfile, AlarmEvent, GameRecord } from './models'
```

## Page Mapping

### Register / Login

Use:

- `RegisterFormValues`
- `RegisterPayload`
- `LoginPayload`
- `AuthResponse`
- `UserSession`
- `AuthState`

### Story Page

Use:

- `UserProfile.has_seen_story`
- `CompleteStoryPayload`
- `UserProfileResponse`

After story completion, call the profile story API and update the session profile.

### Main Alarm Page

Use:

- `UserSession`
- `Alarm`
- `AlarmFormValues`
- `CreateAlarmPayload`
- `UpdateAlarmPayload`
- `AlarmResponse`
- `AlarmListResponse`

### Profile Page

Use:

- `User`
- `UserProfile`
- `UserProfileResponse`
- `MAX_LEVEL`

### Alarm Selection Page

Use:

- `Alarm`
- `AlarmListResponse`

Use `is_active` to show the selected alarm.

### Alarm Trigger Page

Use:

- `AlarmEvent`
- `TriggerAlarmPayload`
- `TriggerAlarmResponse`

### Echo Maze Page

Use:

- `EchoGameState`
- `MazeCell`
- `MazePosition`
- `EchoHint`
- `StartGamePayload`
- `SubmitChallengePayload`

### Memory Card Page

Use:

- `MemoryCardGameState`
- `MemoryCard`
- `StartGamePayload`
- `SubmitChallengePayload`

### Result Page

Use:

- `BattleResult`
- `RewardSummary`
- `AlarmEvent`
- `GameRecord`

### Restart Page

Use:

- `AlarmEvent`
- `Alarm`
- `AlarmListResponse`

The restart flow can send the user back to alarm selection or the main alarm page.

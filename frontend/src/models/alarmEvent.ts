import type { Alarm } from './alarm'
import type { GameRecord } from './gameRecord'

export type AlarmEventStatus =
  | 'triggered'
  | 'in_game'
  | 'snoozed'
  | 'completed'
  | 'failed'

export interface AlarmEvent {
  id: number
  alarm_id: number
  user_id: number
  alarm?: Alarm
  triggered_at: string
  status: AlarmEventStatus
  snooze_count: number
  monster_hp: number
  max_monster_hp: number
  failed_attempts: number
  wake_again_at: string | null
  completed_at: string | null
}

export interface TriggerAlarmPayload {
  alarm_id: number
}

export interface TriggerAlarmSuccessResponse {
  success: true
  message: string
  alarm_event: AlarmEvent
}

export interface SubmitChallengePayload {
  game_record_id: number
  moves: number
  mistakes: number
  max_combo: number
  completed_card_ids: string[]
}

export interface SubmitChallengeSuccessResponse {
  success: true
  message: string
  alarm_event: AlarmEvent
  game_record: GameRecord
}

export interface AlarmEventErrorResponse {
  success: false
  message: string
}

export type TriggerAlarmResponse =
  | TriggerAlarmSuccessResponse
  | AlarmEventErrorResponse

export type SubmitChallengeResponse =
  | SubmitChallengeSuccessResponse
  | AlarmEventErrorResponse

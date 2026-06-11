export type AlarmEventStatus = 'triggered' | 'in_game' | 'completed' | 'failed' | 'snoozed'

export interface AlarmEvent {
  id: number
  alarm_id: number
  user_id: number
  alarm_sound_id: number
  triggered_at: string | null
  status: AlarmEventStatus
  snooze_count: number
  monster_hp: number
  max_monster_hp: number
  failed_attempts: number
  wake_again_at: string | null
  completed_at: string | null
  ring_started_at: string | null
  ring_deadline_at: string | null
  trigger_date: string | null
}

export interface TriggerAlarmPayload {
  alarm_id: number
  user_id?: number
}

export interface SubmitChallengePayload {
  game_record_id: number
  moves: number
  move_path?: Array<'up' | 'down' | 'left' | 'right'>
  mistakes?: number
  max_combo?: number
  completed_card_ids?: string[]
  time_used?: number
  reached_exit?: boolean
  final_position?: { row: number; col: number }
}

export interface TriggerAlarmSuccessResponse {
  success: true
  message?: string
  alarm_event: AlarmEvent
  server_time?: string
  seconds_remaining?: number
  total_failures?: number
}

export interface AlarmEventStatusSuccessResponse {
  success: true
  message?: string
  alarm_event: AlarmEvent
  server_time: string
  seconds_remaining: number
  total_failures: number
  reward: DailyWakeResult | null
}

export interface DailyWakeResult {
  id: number
  user_id: number
  alarm_event_id: number
  result_date: string
  is_success: boolean
  exp_gained: number
  level_before: number
  level_after: number
  streak_before: number
  streak_after: number
  difficulty_before: number
  difficulty_after: number
  created_at: string | null
}

export interface AlarmEventDueSuccessResponse {
  success: true
  message?: string
  alarm_event: AlarmEvent | null
  server_time?: string
  seconds_remaining?: number
  total_failures?: number
  reward?: DailyWakeResult | null
}

export interface SubmitChallengeSuccessResponse {
  success: true
  message?: string
  alarm_event: AlarmEvent
  game_record: import('./gameRecord').GameRecord
  reward: DailyWakeResult | null
}

export interface AlarmEventErrorResponse {
  success: false
  message: string
}

export type TriggerAlarmResponse = TriggerAlarmSuccessResponse | AlarmEventErrorResponse
export type SubmitChallengeResponse = SubmitChallengeSuccessResponse | AlarmEventErrorResponse
export type AlarmEventResponse = TriggerAlarmResponse
export type AlarmEventStatusResponse = AlarmEventStatusSuccessResponse | AlarmEventErrorResponse
export type AlarmEventDueResponse = AlarmEventDueSuccessResponse | AlarmEventErrorResponse

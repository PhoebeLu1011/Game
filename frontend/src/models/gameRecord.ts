import type { AlarmEvent, DailyWakeResult } from './alarmEvent'
import type { MemoryCard, MemoryCardConfig } from './memoryCard'

export type GameType = 'memory_card' | 'echo'

export interface GameRecord {
  id: number
  alarm_event_id: number
  user_id: number
  game_type: GameType
  difficulty: number
  score: number
  attempts: number
  is_success: boolean
  damage: number
  started_at: string | null
  completed_at: string | null
}

export interface StartGamePayload {
  alarm_event_id: number
  game_type: GameType
}

export interface MazePosition {
  row: number
  col: number
}

export interface MazeCell {
  type: 'wall' | 'path' | 'start' | 'exit'
  is_revealed: boolean
}

export interface MazeConfig {
  difficulty: number
  maze_type: string
  rows: number
  cols: number
  echo_enabled: boolean
  visible_radius: number | null
  time_limit: number
}

export interface EchoHint {
  direction: 'up' | 'down' | 'left' | 'right'
  distance: number
  intensity: number
  interval_ms: number
}

export interface StartGameSuccessResponse {
  success: true
  message?: string
  game_record: GameRecord
  memory_card_config?: MemoryCardConfig
  memory_cards?: MemoryCard[]
  maze_config?: MazeConfig
  maze?: { start: MazePosition; exit: MazePosition; grid: MazeCell[][] }
  echo_hint?: EchoHint | null
}

export interface GameRecordErrorResponse {
  success: false
  message: string
}

export type StartGameResponse = StartGameSuccessResponse | GameRecordErrorResponse

export interface SubmitChallengeSuccessResponse {
  success: true
  message?: string
  alarm_event: AlarmEvent
  game_record: GameRecord
  reward: DailyWakeResult | null
}

export type SubmitChallengeResponse = SubmitChallengeSuccessResponse | GameRecordErrorResponse

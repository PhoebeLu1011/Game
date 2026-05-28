import type {
  MemoryCard,
  MemoryCardDifficultyConfig,
} from './memoryCard'

export type GameType = 'echo' | 'memory_card'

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
  started_at: string
  completed_at: string | null
}

export interface StartGamePayload {
  alarm_event_id: number
  game_type: GameType
}

export interface StartGameSuccessResponse {
  success: true
  message: string
  game_record: GameRecord
  memory_card_config?: MemoryCardDifficultyConfig
  memory_cards?: MemoryCard[]
}

export interface GameRecordErrorResponse {
  success: false
  message: string
}

export type StartGameResponse =
  | StartGameSuccessResponse
  | GameRecordErrorResponse

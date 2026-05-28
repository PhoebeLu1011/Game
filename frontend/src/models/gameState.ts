import type { AlarmEvent } from './alarmEvent'
import type { GameRecord, GameType } from './gameRecord'
import type {
  MemoryCard,
  MemoryCardDifficultyConfig,
} from './memoryCard'
import type { UserProfile } from './userProfile'

export interface MazePosition {
  row: number
  col: number
}

export type MazeCellType = 'path' | 'wall' | 'start' | 'exit'

export interface MazeCell {
  position: MazePosition
  type: MazeCellType
  isRevealed: boolean
}

export interface EchoHint {
  direction: 'up' | 'down' | 'left' | 'right'
  distance: number
}

export interface EchoGameState {
  grid: MazeCell[][]
  playerPosition: MazePosition
  exitPosition: MazePosition
  echoHint: EchoHint | null
  moves: number
  timeRemaining: number
  isSubmitting: boolean
}

export interface MemoryCardGameState {
  cards: MemoryCard[]
  config: MemoryCardDifficultyConfig
  flippedCardIds: string[]
  matchedPairs: number
  moves: number
  mistakes: number
  combo: number
  maxCombo: number
  timeRemaining: number
  isLocked: boolean
  isShuffling: boolean
  isBlurred: boolean
  isCompleted: boolean
  isSubmitting: boolean
}

export interface GameResult {
  game_type: GameType
  is_success: boolean
  score: number
  attempts: number
  damage: number
}

export interface RewardSummary {
  exp_gained: number
  level_before: number
  level_after: number
  did_level_up: boolean
  profile: UserProfile
}

export interface BattleResult {
  alarm_event: AlarmEvent
  game_record: GameRecord
  reward: RewardSummary | null
}

export type MemoryCardDifficulty = 1 | 2 | 3 | 4 | 5

export type MemoryCardType = 'pair' | 'trap'

export type MemoryCardStatus =
  | 'hidden'
  | 'revealed'
  | 'matched'
  | 'locked'

export interface MemoryCardDifficultyConfig {
  difficulty: MemoryCardDifficulty
  rows: number
  cols: number
  pair_count: number
  trap_count: number
  time_limit: number
}

export interface MemoryCard {
  id: string
  type: MemoryCardType
  value: string
  status: MemoryCardStatus
}

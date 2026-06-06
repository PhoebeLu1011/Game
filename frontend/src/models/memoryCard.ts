export type MemoryCardStatus = 'hidden' | 'revealed' | 'matched'
export type MemoryCardType = 'pair' | 'trap'
export type MemoryCardDifficulty = 1 | 2 | 3 | 4 | 5

export interface MemoryCard {
  id: string
  type: MemoryCardType
  value: string
  status: MemoryCardStatus
}

export interface MemoryCardConfig {
  difficulty: number
  rows: number
  cols: number
  pair_count: number
  trap_count: number
  time_limit: number
}

export type MemoryCardDifficultyConfig = MemoryCardConfig

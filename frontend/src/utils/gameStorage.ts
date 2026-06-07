import type { AlarmEvent } from '../models/alarmEvent'

export const GAME_STORAGE_KEYS = {
  alarmEvent: 'current_alarm_event',
  gameRecord: 'current_game_record',
  memoryCards: 'current_memory_cards',
  memoryConfig: 'current_memory_config',
  memoryResult: 'memory_game_result',
  maze: 'current_maze',
  mazeConfig: 'current_maze_config',
  echoHint: 'current_echo_hint',
  echoResult: 'echo_game_result',
  dailyWakeReward: 'daily_wake_reward',
} as const

export type GameStorageKey = typeof GAME_STORAGE_KEYS[keyof typeof GAME_STORAGE_KEYS]

export function readGameStorage<T>(key: GameStorageKey): T | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null

  try {
    return JSON.parse(raw) as T
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export function writeGameStorage(key: GameStorageKey, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function clearGameStorage() {
  Object.values(GAME_STORAGE_KEYS).forEach(key => localStorage.removeItem(key))
}

export function storeDetectedAlarmEvent(alarmEvent: AlarmEvent) {
  const currentEvent = readGameStorage<AlarmEvent>(GAME_STORAGE_KEYS.alarmEvent)

  if (currentEvent?.id !== alarmEvent.id) {
    clearGameStorage()
  }

  writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, alarmEvent)
}

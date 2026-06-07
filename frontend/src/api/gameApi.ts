import { apiFetch } from './apiClient'
import type {
  StartGameResponse,
  SubmitChallengeResponse,
  GameType,
} from '../models/gameRecord'

export async function startGame(alarmEventId: number, gameType: GameType) {
  const data = await apiFetch<StartGameResponse>('/games/start', {
    method: 'POST',
    body: JSON.stringify({ alarm_event_id: alarmEventId, game_type: gameType }),
  })
  if (!data.success) throw new Error(data.message)
  return data
}

export async function submitMemoryCardGame(input: {
  game_record_id: number
  moves: number
  mistakes: number
  max_combo: number
  completed_card_ids: string[]
}) {
  const data = await apiFetch<SubmitChallengeResponse>('/games/submit', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (!data.success) throw new Error(data.message)
  return data
}

export async function submitEchoGame(input: {
  game_record_id: number
  moves: number
  move_path: Array<'up' | 'down' | 'left' | 'right'>
  time_used: number
  reached_exit: boolean
  final_position: { row: number; col: number }
}) {
  const data = await apiFetch<SubmitChallengeResponse>('/games/submit', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (!data.success) throw new Error(data.message)
  return data
}

import type { MemoryCard } from '../../models/memoryCard'

export type MemoryCardGameState = {
  cards: MemoryCard[]
  flippedIds: string[]
  matchedPairs: number
  moves: number
  mistakes: number
  combo: number
  maxCombo: number
  isLocked: boolean
}

export type MemoryCardGameAction =
  | { type: 'FLIP_CARD'; cardId: string }
  | { type: 'RESOLVE_PAIR' }

export function createInitialMemoryCardState(cards: MemoryCard[]): MemoryCardGameState {
  return {
    cards: cards.map(card => ({ ...card, status: 'hidden' })),
    flippedIds: [],
    matchedPairs: 0,
    moves: 0,
    mistakes: 0,
    combo: 0,
    maxCombo: 0,
    isLocked: false,
  }
}

export function memoryCardReducer(
  state: MemoryCardGameState,
  action: MemoryCardGameAction,
): MemoryCardGameState {
  if (action.type === 'FLIP_CARD') {
    if (state.isLocked || state.flippedIds.length >= 2) return state

    const card = state.cards.find(candidate => candidate.id === action.cardId)
    if (!card || card.status !== 'hidden') return state
    if (card.type === 'trap') {
      return {
        ...state,
        mistakes: state.mistakes + 1,
        combo: 0,
      }
    }

    const flippedIds = [...state.flippedIds, card.id]
    return {
      ...state,
      cards: state.cards.map(candidate => (
        candidate.id === card.id
          ? { ...candidate, status: 'revealed' }
          : candidate
      )),
      flippedIds,
      moves: state.moves + (flippedIds.length === 2 ? 1 : 0),
      isLocked: flippedIds.length === 2,
    }
  }

  if (state.flippedIds.length !== 2) return state
  const [firstId, secondId] = state.flippedIds
  const firstCard = state.cards.find(card => card.id === firstId)
  const secondCard = state.cards.find(card => card.id === secondId)
  const isMatch = firstCard?.value === secondCard?.value

  if (isMatch) {
    const combo = state.combo + 1
    return {
      ...state,
      cards: state.cards.map(card => (
        card.id === firstId || card.id === secondId
          ? { ...card, status: 'matched' }
          : card
      )),
      flippedIds: [],
      matchedPairs: state.matchedPairs + 1,
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      isLocked: false,
    }
  }

  return {
    ...state,
    cards: state.cards.map(card => (
      card.id === firstId || card.id === secondId
        ? { ...card, status: 'hidden' }
        : card
    )),
    flippedIds: [],
    mistakes: state.mistakes + 1,
    combo: 0,
    isLocked: false,
  }
}

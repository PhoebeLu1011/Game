import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startGame, submitMemoryCardGame } from '../../api/gameApi'
import type { GameRecord } from '../../models/gameRecord'
import type { MemoryCard, MemoryCardConfig } from '../../models/memoryCard'
import { GAME_STORAGE_KEYS, readGameStorage, writeGameStorage } from '../../utils/gameStorage'

const SYMBOL_MAP: Record<string, string> = {
  symbol_1: '🦖',
  symbol_2: '☢️',
  symbol_3: '⚡',
  symbol_4: '🌋',
  symbol_5: '🩸',
  symbol_6: '💀',
  symbol_7: '🌀',
  symbol_8: '🔱',
  symbol_9: '🧬',
  symbol_10: '🔥',
  symbol_11: '🦴',
  symbol_12: '🌊',
  symbol_13: '🪨',
  symbol_14: '🛡️',
  trap: '💣',
}

export default function MemoryCardGame() {
  const navigate = useNavigate()
  const [showStory, setShowStory] = useState(true)
  const [cards, setCards] = useState<MemoryCard[]>(() => {
    const savedCards = readGameStorage<MemoryCard[]>(GAME_STORAGE_KEYS.memoryCards)
    return savedCards?.map(card => ({ ...card, status: 'hidden' as const })) ?? []
  })
  const [gameRecord] = useState<GameRecord | null>(() => readGameStorage<GameRecord>(GAME_STORAGE_KEYS.gameRecord))
  const [config] = useState<MemoryCardConfig | null>(() => readGameStorage<MemoryCardConfig>(GAME_STORAGE_KEYS.memoryConfig))
  const [flippedIds, setFlippedIds] = useState<string[]>([])
  const [matchedPairs, setMatchedPairs] = useState(0)
  const [moves, setMoves] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const hpPercent = useMemo(() => {
    if (!config) return 100
    return Math.max(0, 100 - (matchedPairs / config.pair_count) * 50)
  }, [matchedPairs, config])

  const finishMemoryGame = async (nextCards: MemoryCard[], finalMoves: number, finalMaxCombo: number) => {
    if (!gameRecord || isSubmitting) return

    setIsSubmitting(true)
    try {
      const completedCardIds = nextCards
        .filter(card => card.type === 'pair' && card.status === 'matched')
        .map(card => card.id)

      const result = await submitMemoryCardGame({
        game_record_id: gameRecord.id,
        moves: finalMoves,
        mistakes,
        max_combo: finalMaxCombo,
        completed_card_ids: completedCardIds,
      })

      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, result.alarm_event)
      writeGameStorage(GAME_STORAGE_KEYS.memoryResult, result.game_record)
      if (result.reward) {
        writeGameStorage(GAME_STORAGE_KEYS.dailyWakeReward, result.reward)
      }

      if (result.alarm_event.status === 'completed' || result.alarm_event.status === 'failed') {
        navigate('/result')
        return
      }

      if (result.alarm_event.status === 'triggered') {
        navigate('/battle')
        return
      }

      const nextAlarmEventId = result.alarm_event?.id
      if (!nextAlarmEventId) throw new Error('找不到 alarm_event_id')

      const echoStart = await startGame(nextAlarmEventId, 'echo')
      writeGameStorage(GAME_STORAGE_KEYS.gameRecord, echoStart.game_record)
      writeGameStorage(GAME_STORAGE_KEYS.maze, echoStart.maze || null)
      writeGameStorage(GAME_STORAGE_KEYS.mazeConfig, echoStart.maze_config || null)
      writeGameStorage(GAME_STORAGE_KEYS.echoHint, echoStart.echo_hint || null)
      navigate('/game/echo')
    } catch (err) {
      alert(err instanceof Error ? err.message : '送出記憶遊戲失敗')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCard = (id: string) => {
    if (isLocked || flippedIds.length >= 2 || isSubmitting) return
    const card = cards.find(c => c.id === id)
    if (!card || card.status !== 'hidden') return
    if (card.type === 'trap') {
      setMistakes(prev => prev + 1)
      setCombo(0)
      return
    }

    const nextCards = cards.map(c => c.id === id ? { ...c, status: 'revealed' as const } : c)
    const nextFlipped = [...flippedIds, id]
    setCards(nextCards)
    setFlippedIds(nextFlipped)

    if (nextFlipped.length === 2) {
      setIsLocked(true)
      setMoves(prev => prev + 1)

      setTimeout(() => {
        const [id1, id2] = nextFlipped
        const c1 = nextCards.find(c => c.id === id1)
        const c2 = nextCards.find(c => c.id === id2)
        const finalMoves = moves + 1

        if (c1?.value === c2?.value) {
          const matchedCards = nextCards.map(c =>
            c.id === id1 || c.id === id2 ? { ...c, status: 'matched' as const } : c
          )
          const nextMatchedPairs = matchedPairs + 1
          const nextCombo = combo + 1
          const nextMaxCombo = Math.max(maxCombo, nextCombo)

          setCards(matchedCards)
          setFlippedIds([])
          setMatchedPairs(nextMatchedPairs)
          setCombo(nextCombo)
          setMaxCombo(nextMaxCombo)
          setIsLocked(false)

          if (config && nextMatchedPairs === config.pair_count) {
            setTimeout(() => void finishMemoryGame(matchedCards, finalMoves, nextMaxCombo), 600)
          }
        } else {
          setMistakes(prev => prev + 1)
          setCombo(0)
          setCards(nextCards.map(c =>
            c.id === id1 || c.id === id2 ? { ...c, status: 'hidden' as const } : c
          ))
          setFlippedIds([])
          setIsLocked(false)
        }
      }, 700)
    }
  }

  const gridCols = config?.cols || 4

  return (
    <div style={{ height: '100%', padding: '25px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '20rem', opacity: 0.05, pointerEvents: 'none' }}>🦖</div>

      <div className="hud-label">STAGE 01: MEMORY OVERRIDE</div>
      <div style={{ margin: '15px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--danger)', marginBottom: '5px' }}>
          <span>MONSTER HP</span><span>{Math.round(hpPercent)}%</span>
        </div>
        <div style={{ height: '8px', background: '#000', borderRadius: '4px', border: '1px solid var(--primary)', overflow: 'hidden' }}>
          <div style={{ width: `${hpPercent}%`, height: '100%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary)', transition: '0.3s' }} />
        </div>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gap: '10px', alignContent: 'center' }}>
        {cards.map(card => (
          <div key={card.id} onClick={() => handleCard(card.id)} style={{ aspectRatio: '1', background: card.status === 'hidden' ? 'var(--panel)' : 'var(--primary)', border: '1px solid var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', opacity: card.status === 'matched' ? 0.3 : 1, transition: '0.3s' }}>
            {card.status !== 'hidden' ? (SYMBOL_MAP[card.value] || card.value) : '?'}
          </div>
        ))}
      </div>

      <button
        style={{ background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px', borderRadius: '8px' }}
        disabled={isSubmitting}
        onClick={() => void finishMemoryGame(cards, moves, maxCombo)}
      >
        放棄本次挑戰
      </button>

      {showStory && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(2, 6, 23, 0.98)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
          <div className="glass-panel">
            <h3 style={{ color: 'var(--primary)' }}>[ 指令：意識重組 ]</h3>
            <p style={{ fontSize: '0.85rem', lineHeight: '1.7', color: 'var(--text-dim)' }}>找出配對的記憶碼。完成後系統會自動送出結果並進入深海潛行。</p>
            <button className="game-btn" style={{ width: '100%', marginTop: '20px' }} onClick={() => setShowStory(false)}>啟動連結</button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { startGame, submitMemoryCardGame } from '../../api/gameApi'
import type { GameRecord } from '../../models/gameRecord'
import type { MemoryCard, MemoryCardConfig } from '../../models/memoryCard'
import { GAME_STORAGE_KEYS, readGameStorage, writeGameStorage } from '../../utils/gameStorage'
import { createInitialMemoryCardState, memoryCardReducer } from './memoryCardReducer'

// 引入戰術圖標
import { 
  Zap, Shield, Flame, Skull, Dna, Target, 
  Activity, Bug, Bomb, CircleHelp, ZapOff, 
  Radiation, Thermometer, Brain, Microscope 
} from 'lucide-react'

// 1. 強化圖標映射：使用極高對比的顏色
const SYMBOL_MAP: Record<string, { icon: ReactNode, color: string }> = {
  symbol_1: { icon: <Zap size={32} />, color: '#facc15' },        // 明亮黃
  symbol_2: { icon: <Shield size={32} />, color: '#38bdf8' },     // 原子藍
  symbol_3: { icon: <Flame size={32} />, color: '#fb923c' },      // 餘燼橘
  symbol_4: { icon: <Skull size={32} />, color: '#f87171' },      // 警示紅
  symbol_5: { icon: <Dna size={32} />, color: '#4ade80' },        // 突變綠
  symbol_6: { icon: <Target size={32} />, color: '#f472b6' },     // 核心粉
  symbol_7: { icon: <Activity size={32} />, color: '#22d3ee' },   // 脈搏青
  symbol_8: { icon: <Bug size={32} />, color: '#a78bfa' },        // 寄生紫
  symbol_9: { icon: <Radiation size={32} />, color: '#fbbf24' },  // 輻射金
  symbol_10: { icon: <Thermometer size={32} />, color: '#fb7185' },// 體溫紅
  symbol_11: { icon: <Brain size={32} />, color: '#818cf8' },     // 意識藍
  symbol_12: { icon: <Microscope size={32} />, color: '#c084fc' },// 實驗紫
  trap: { icon: <Bomb size={32} className="animate-bounce" />, color: '#ff0000' }
}

export default function MemoryCardGame() {
  const navigate = useNavigate()
  const [showStory, setShowStory] = useState(true)
  
  // 資料載入
  const [gameState, dispatch] = useReducer(memoryCardReducer, undefined, () => {
    const savedCards = readGameStorage<MemoryCard[]>(GAME_STORAGE_KEYS.memoryCards)
    return createInitialMemoryCardState(savedCards ?? [])
  })
  const [gameRecord] = useState<GameRecord | null>(() => readGameStorage<GameRecord>(GAME_STORAGE_KEYS.gameRecord))
  const [config] = useState<MemoryCardConfig | null>(() => readGameStorage<MemoryCardConfig>(GAME_STORAGE_KEYS.memoryConfig))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [timeLeft, setTimeLeft] = useState<number>(config?.time_limit ?? 60)

  const hpPercent = useMemo(() => {
    if (!config || config.pair_count === 0) return 100
    return Math.max(50, 100 - (gameState.matchedPairs / config.pair_count) * 50)
  }, [gameState.matchedPairs, config])

  const finishMemoryGame = useCallback(async (
    nextCards: MemoryCard[],
    finalMoves: number,
    finalMaxCombo: number,
    isFail = false,
  ) => {
    if (!gameRecord || isSubmitting) return
    setIsSubmitting(true)
    try {
      const completedCardIds = nextCards.filter(c => c.status === 'matched').map(c => c.id)
      const result = await submitMemoryCardGame({
        game_record_id: gameRecord.id, moves: finalMoves, mistakes: gameState.mistakes, max_combo: finalMaxCombo, completed_card_ids: completedCardIds,
      })

      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, result.alarm_event)
      writeGameStorage(GAME_STORAGE_KEYS.memoryResult, result.game_record)

      // 如果時間到或失敗
      if (isFail || result.alarm_event.status === 'failed') {
        navigate('/failed'); return
      }

      // 關鍵：如果任務還沒「Completed」，代表要進下一關
      if (result.alarm_event.status === 'in_game' || result.alarm_event.status === 'triggered') {
        const echoStart = await startGame(result.alarm_event.id, 'echo') // 啟動迷宮
        writeGameStorage(GAME_STORAGE_KEYS.gameRecord, echoStart.game_record)
        writeGameStorage(GAME_STORAGE_KEYS.maze, echoStart.maze || null)
        writeGameStorage(GAME_STORAGE_KEYS.mazeConfig, echoStart.maze_config || null)
        navigate('/game/echo')
      } else {
        navigate('/result')
      }
    } catch { navigate('/failed') }
    finally { setIsSubmitting(false) }
  }, [gameRecord, gameState.mistakes, isSubmitting, navigate])

  // 計時器
  useEffect(() => {
    if (showStory || isSubmitting || timeLeft <= 0) return
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          void finishMemoryGame(gameState.cards, gameState.moves, gameState.maxCombo)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [finishMemoryGame, gameState.cards, gameState.maxCombo, gameState.moves, isSubmitting, showStory, timeLeft])

  useEffect(() => {
    if (!config || gameState.matchedPairs !== config.pair_count) return
    const timer = setTimeout(() => {
      void finishMemoryGame(gameState.cards, gameState.moves, gameState.maxCombo)
    }, 600)
    return () => clearTimeout(timer)
  }, [config, finishMemoryGame, gameState.cards, gameState.matchedPairs, gameState.maxCombo, gameState.moves])

  const handleCard = (id: string) => {
    if (gameState.isLocked || gameState.flippedIds.length >= 2 || isSubmitting || timeLeft <= 0) return
    const card = gameState.cards.find(c => c.id === id)
    if (!card || card.status !== 'hidden') return
    dispatch({ type: 'FLIP_CARD', cardId: id })

    if (card.type !== 'trap' && gameState.flippedIds.length === 1) {
      setTimeout(() => dispatch({ type: 'RESOLVE_PAIR' }), 800)
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#020617] text-white p-6 relative overflow-hidden">
      {/* 1. 背景裝飾 */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
        <Radiation size={400} />
      </div>

      {/* 2. HUD 頂部 */}
      <header className="flex justify-between items-end mb-6 z-10">
        <div>
          <div className="text-[0.6rem] tracking-[0.3em] text-emerald-400 font-black">G-DEFENSE SYSTEM</div>
          <div className="text-xl font-black italic text-white">MEMORY OVERRIDE</div>
        </div>
        <div className="text-right">
          <div className="text-[0.6rem] font-bold text-emerald-500">SYNC_LIMIT</div>
          <div className={`text-2xl font-mono font-black ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}>
            {timeLeft}s
          </div>
        </div>
      </header>

      {/* 3. 狀態條 */}
      <div className="space-y-3 mb-6 z-10">
        <div className="flex justify-between text-[0.6rem] font-bold tracking-tighter">
          <span className="text-red-500">MONSTER VITALITY</span>
          <span className="text-red-500">{Math.round(hpPercent)}%</span>
        </div>
        <div className="h-2 w-full bg-slate-900 rounded-full border border-red-500/20 overflow-hidden shadow-[0_0_10px_rgba(239,68,68,0.1)]">
          <div className="h-full bg-red-600 transition-all duration-500 shadow-[0_0_15px_#ef4444]" style={{ width: `${hpPercent}%` }} />
        </div>
        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-400 transition-all duration-1000 linear" style={{ width: `${(timeLeft / (config?.time_limit ?? 60)) * 100}%` }} />
        </div>
      </div>

      {/* 4. 遊戲網格 (3D 翻牌結構修正) */}
      <div className="flex-1 grid gap-3 content-center z-10" style={{ gridTemplateColumns: `repeat(${config?.cols || 4}, 1fr)` }}>
        {gameState.cards.map(card => {
          const symbol = SYMBOL_MAP[card.value] || { icon: <CircleHelp />, color: '#666' };
          return (
            <div 
              key={card.id} 
              onClick={() => handleCard(card.id)}
              className="aspect-square perspective-1000 cursor-pointer"
            >
              <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${card.status !== 'hidden' ? 'rotate-y-180' : ''}`}>
                
                {/* 卡牌背面 (未翻開) */}
                <div className="absolute inset-0 backface-hidden bg-slate-900 border border-emerald-500/30 rounded-xl flex items-center justify-center shadow-inner">
                  <div className="text-emerald-500/20 font-black text-2xl italic">?</div>
                </div>

                {/* 卡牌正面 (已翻開) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-800 border-2 border-emerald-400 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                  <div style={{ color: symbol.color }}>
                    {symbol.icon}
                  </div>
                </div>

              </div>
            </div>
          )
        })}
      </div>

      {/* 5. 底部按鈕 */}
      <button 
        className="mt-8 border border-red-500/50 text-red-500 py-3 rounded-xl text-xs font-black tracking-[0.2em] hover:bg-red-500/10 active:scale-95 transition-all z-10"
        onClick={() => void finishMemoryGame(gameState.cards, gameState.moves, gameState.maxCombo, true)}
      >
        ABORT CHALLENGE
      </button>

      {/* 6. 指令視窗 (CSS 修正) */}
      {showStory && (
        <div className="absolute inset-0 bg-black/90 z-[100] flex items-center justify-center p-8 backdrop-blur-md">
          <div className="bg-[#0f172a] border border-emerald-500/50 p-8 rounded-3xl text-center max-w-sm shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            <div className="text-emerald-400 mb-4 flex justify-center"><ZapOff size={48} /></div>
            <h3 className="text-emerald-400 font-black text-xl mb-4 tracking-tighter">記憶翻牌</h3>
            <p className="text-slate-400 text-sm leading-loose mb-8">
              怪獸正在侵蝕你的大腦。<br/>
              找出 <span className="text-emerald-400 font-bold">成對的記憶節點</span> 奪回大腦的控制權。<br/>
              難度：<span className="text-white">LEVEL {config?.difficulty}</span>
            </p>
            <button className="w-full bg-emerald-500 text-black py-4 rounded-2xl font-black tracking-widest hover:bg-emerald-400 transition-all" onClick={() => setShowStory(false)}>
              開始攔截
            </button>
          </div>
        </div>
      )}

      {/* 7. CSS 特效注入 */}
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  )
}

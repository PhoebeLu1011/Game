import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { submitEchoGame } from '../../api/gameApi'
import type { AlarmEvent } from '../../models/alarmEvent'
import type { GameRecord, MazeCell, MazeConfig, MazePosition } from '../../models/gameRecord'
import { GAME_STORAGE_KEYS, readGameStorage, writeGameStorage } from '../../utils/gameStorage'

const rotationMap = {
  up: '0deg',
  down: '180deg',
  left: '-90deg',
  right: '90deg',
}

type Direction = keyof typeof rotationMap
type SavedMaze = { start: MazePosition; exit: MazePosition; grid: MazeCell[][] }

export default function EchoMazeGame() {
  const navigate = useNavigate()
  const audioCtx = useRef<AudioContext | null>(null)
  const startedAt = useRef(0)

  const [savedMaze] = useState<SavedMaze | null>(() => readGameStorage<SavedMaze>(GAME_STORAGE_KEYS.maze))
  const [grid] = useState<MazeCell[][]>(() => savedMaze?.grid ?? [])
  const [config] = useState<MazeConfig | null>(() => readGameStorage<MazeConfig>(GAME_STORAGE_KEYS.mazeConfig))
  const [gameRecord] = useState<GameRecord | null>(() => readGameStorage<GameRecord>(GAME_STORAGE_KEYS.gameRecord))
  const [pos, setPos] = useState<MazePosition>(() => savedMaze?.start ?? { row: 1, col: 1 })
  const [exitPos] = useState<MazePosition>(() => savedMaze?.exit ?? { row: 5, col: 5 })
  const [facing, setFacing] = useState<Direction>('down')
  const [isPinging, setIsPinging] = useState(false)
  const [showStory, setShowStory] = useState(true)
  const [moves, setMoves] = useState(0)
  const [movePath, setMovePath] = useState<Direction[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const initAudio = () => {
    if (!audioCtx.current) {
      const audioWindow = window as Window & typeof globalThis & {
        webkitAudioContext?: typeof AudioContext
      }
      const AudioContextConstructor = window.AudioContext || audioWindow.webkitAudioContext
      if (!AudioContextConstructor) return
      audioCtx.current = new AudioContextConstructor()
    }
  }

  const isWalkable = (row: number, col: number) => {
    const cell = grid[row]?.[col]
    return cell && cell.type !== 'wall'
  }

  const triggerSonar = () => {
    initAudio()
    if (isPinging || grid.length === 0) return

    setIsPinging(true)
    setTimeout(() => setIsPinging(false), 800)

    let dist = 0
    let dr = 0
    let dc = 0
    if (facing === 'up') dr = -1
    else if (facing === 'down') dr = 1
    else if (facing === 'left') dc = -1
    else if (facing === 'right') dc = 1

    let checkR = pos.row
    let checkC = pos.col
    while (isWalkable(checkR + dr, checkC + dc)) {
      checkR += dr
      checkC += dc
      dist++
    }

    const ctx = audioCtx.current!
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const echoDelay = dist * 0.4
    const playTime = ctx.currentTime + echoDelay

    osc.connect(gain).connect(ctx.destination)
    osc.frequency.setValueAtTime(440, playTime)
    osc.start(playTime)
    gain.gain.setValueAtTime(0.5, playTime)
    gain.gain.exponentialRampToValueAtTime(0.001, playTime + 0.3)
    osc.stop(playTime + 0.4)
  }

  const finishMaze = async (
    finalPos: MazePosition,
    finalMovePath: Direction[],
    reachedExit = true,
  ) => {
    if (!gameRecord || isSubmitting) return

    setIsSubmitting(true)
    try {
      const timeUsed = Math.floor((Date.now() - startedAt.current) / 1000)
      const result = await submitEchoGame({
        game_record_id: gameRecord.id,
        moves: finalMovePath.length,
        move_path: finalMovePath,
        time_used: timeUsed,
        reached_exit: reachedExit,
        final_position: finalPos,
      })
      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, result.alarm_event)
      writeGameStorage(GAME_STORAGE_KEYS.echoResult, result.game_record)
      if (result.reward) {
        writeGameStorage(GAME_STORAGE_KEYS.dailyWakeReward, result.reward)
      }
      const alarmEvent = result.alarm_event as AlarmEvent
      navigate(alarmEvent.status === 'triggered' ? '/battle' : '/result')
    } catch (err) {
      alert(err instanceof Error ? err.message : '送出迷宮遊戲失敗')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMove = (dr: number, dc: number, moveDir: Direction) => {
    setFacing(moveDir)
    if (isSubmitting) return

    const target = { row: pos.row + dr, col: pos.col + dc }
    if (isWalkable(target.row, target.col)) {
      const nextMoves = moves + 1
      const nextMovePath = [...movePath, moveDir]
      setMoves(nextMoves)
      setMovePath(nextMovePath)
      setPos(target)

      if (target.row === exitPos.row && target.col === exitPos.col) {
        setTimeout(() => void finishMaze(target, nextMovePath), 500)
      }
    }
  }

  const rows = grid.length || 7
  const cols = grid[0]?.length || 7
  const cellSize = rows >= 11 ? 30 : rows >= 9 ? 36 : 45

  return (
    <div style={{ height: '100%', backgroundColor: '#020617', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid var(--primary)' }}>
        <div className="hud-label">STAGE 02: 哥吉拉巢穴探測</div>
        <div style={{ color: 'var(--primary)', fontSize: '0.7rem', marginTop: '5px' }}>
          感測器方向：{facing.toUpperCase()} · Moves: {moves} · Difficulty: {config?.difficulty ?? '-'}
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle, #064e3b 0%, #020617 90%)' }}>
        <div style={{ position: 'absolute', fontSize: '15rem', opacity: 0.05, pointerEvents: 'none' }}>🦖</div>

        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`, gridTemplateRows: `repeat(${rows}, ${cellSize}px)` }}>
          {grid.map((row, r) => row.map((cell, c) => (
            <div key={`${r}-${c}`} style={{ width: `${cellSize}px`, height: `${cellSize}px`, position: 'relative' }}>
              {cell.type === 'wall' && <div style={{ width: '100%', height: '100%', background: 'rgba(15, 23, 42, 0.35)' }} />}
              {r === exitPos.row && c === exitPos.col && (
                <div style={{ color: 'var(--gold)', fontWeight: 'bold', fontSize: '0.7rem', textAlign: 'center', lineHeight: `${cellSize}px`, textShadow: '0 0 10px var(--gold)', animation: 'pulse 1s infinite' }}>EXIT</div>
              )}
              {r === pos.row && c === pos.col && (
                <div style={{ width: '14px', height: '14px', background: '#fff', borderRadius: '50%', boxShadow: '0 0 15px var(--primary)', position: 'absolute', top: `${(cellSize - 14) / 2}px`, left: `${(cellSize - 14) / 2}px`, zIndex: 10 }} />
              )}
              {r === pos.row && c === pos.col && isPinging && (
                <div className="sonar-cone" style={{ position: 'absolute', width: '300px', height: '300px', background: 'rgba(16, 185, 129, 0.2)', top: `${cellSize / 2 - 150}px`, left: `${cellSize / 2 - 150}px`, zIndex: 5, borderRadius: '50%', transform: `rotate(${rotationMap[facing]})`, clipPath: 'polygon(50% 50%, 35% 0%, 65% 0%)' }} />
              )}
            </div>
          )))}
        </div>
      </div>

      <div className="glass-panel" style={{ margin: '15px', borderRadius: '30px', padding: '15px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          <div />
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(-1, 0, 'up')}>▲</button>
          <div />
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(0, -1, 'left')}>◀</button>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <button onClick={triggerSonar} style={{ background: 'var(--accent)', borderRadius: '50%', width: '55px', height: '55px', color: '#fff', border: 'none', fontWeight: 'bold' }}>PING</button>
          </div>
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(0, 1, 'right')}>▶</button>
          <div />
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(1, 0, 'down')}>▼</button>
          <div />
        </div>
        <button
          style={{ width: '100%', marginTop: '12px', background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px', borderRadius: '8px' }}
          disabled={isSubmitting}
          onClick={() => void finishMaze(pos, movePath, false)}
        >
          放棄本次挑戰
        </button>
      </div>

      {showStory && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(2, 6, 23, 0.98)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
          <div className="glass-panel">
            <h3 style={{ color: 'var(--accent)', marginBottom: '15px' }}>[ 指令：深海潛行 ]</h3>
            <p style={{ fontSize: '0.85rem', lineHeight: '1.7', color: 'var(--text-dim)' }}>
              白點為你的座標，找到 <strong>EXIT</strong> 執行核心打擊。<br /><br />
              <strong>回聲秒數越長 = 前方路越深</strong><br />
              <strong>回聲馬上響起 = 撞牆</strong>
            </p>
            <button className="game-btn" style={{ width: '100%', marginTop: '20px', background: 'var(--accent)' }} onClick={() => {
              startedAt.current = Date.now()
              setShowStory(false)
            }}>初始化系統</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        .sonar-cone { animation: cone-expand 0.7s ease-out forwards; }
        @keyframes cone-expand { from { transform: scale(0) rotate(${rotationMap[facing]}); opacity: 1; } to { transform: scale(1.4) rotate(${rotationMap[facing]}); opacity: 0; } }
      `}</style>
    </div>
  )
}

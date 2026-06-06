import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getAlarmEventStatus,
  startAlarmEvent,
  timeoutAlarmEvent,
  wakeAlarmEvent,
} from '../../api/alarmApi'
import { startGame } from '../../api/gameApi'
import type { AlarmEvent } from '../../models/alarmEvent'
import { GAME_STORAGE_KEYS, readGameStorage, writeGameStorage } from '../../utils/gameStorage'

function secondsUntil(value: string | null) {
  if (!value) return 0
  return Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 1000))
}

export default function MonsterBattle() {
  const navigate = useNavigate()
  const [alarmEvent, setAlarmEvent] = useState<AlarmEvent | null>(() => readGameStorage<AlarmEvent>(GAME_STORAGE_KEYS.alarmEvent))
  const [secondsRemaining, setSecondsRemaining] = useState(0)
  const [error, setError] = useState('')
  const [isStarting, setIsStarting] = useState(false)
  const audioContext = useRef<AudioContext | null>(null)
  const oscillator = useRef<OscillatorNode | null>(null)
  const gain = useRef<GainNode | null>(null)
  const actionPending = useRef(false)
  const alarmEventId = alarmEvent?.id

  const saveEvent = useCallback((event: AlarmEvent) => {
    setAlarmEvent(event)
    writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, event)
  }, [])

  const stopRinging = useCallback(() => {
    try {
      oscillator.current?.stop()
    } catch {
      // The oscillator may already be stopped.
    }
    oscillator.current = null
    gain.current?.disconnect()
    gain.current = null
  }, [])

  const startRinging = useCallback(async () => {
    if (oscillator.current) return
    const AudioContextConstructor = window.AudioContext
    if (!AudioContextConstructor) return

    const context = audioContext.current ?? new AudioContextConstructor()
    audioContext.current = context
    await context.resume()

    const nextOscillator = context.createOscillator()
    const nextGain = context.createGain()
    nextOscillator.type = 'square'
    nextOscillator.frequency.value = 880
    nextGain.gain.value = 0.12
    nextOscillator.connect(nextGain).connect(context.destination)
    nextOscillator.start()
    oscillator.current = nextOscillator
    gain.current = nextGain
  }, [])

  useEffect(() => {
    if (!alarmEventId) {
      navigate('/dashboard')
      return
    }

    const syncStatus = async () => {
      try {
        const result = await getAlarmEventStatus(alarmEventId)
        saveEvent(result.alarm_event)
        if (result.reward) {
          writeGameStorage(GAME_STORAGE_KEYS.dailyWakeReward, result.reward)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '讀取鬧鐘狀態失敗')
      }
    }

    void syncStatus()
    const syncId = window.setInterval(() => void syncStatus(), 5_000)
    return () => window.clearInterval(syncId)
  }, [alarmEventId, navigate, saveEvent])

  useEffect(() => {
    if (!alarmEvent) return

    if (alarmEvent.status === 'triggered') {
      void startRinging().catch(() => {
        // Browsers may require a user gesture before audio can start.
      })
    } else {
      stopRinging()
    }

    const tick = () => {
      const target = alarmEvent.status === 'snoozed'
        ? alarmEvent.wake_again_at
        : alarmEvent.ring_deadline_at
      setSecondsRemaining(secondsUntil(target))
    }
    tick()
    const tickId = window.setInterval(tick, 1_000)
    return () => window.clearInterval(tickId)
  }, [alarmEvent, startRinging, stopRinging])

  useEffect(() => {
    if (!alarmEvent || secondsRemaining > 0 || actionPending.current) return
    const deadline = alarmEvent.status === 'snoozed'
      ? alarmEvent.wake_again_at
      : alarmEvent.ring_deadline_at
    if (!deadline || secondsUntil(deadline) > 0) return

    const handleDeadline = async () => {
      actionPending.current = true
      try {
        if (alarmEvent.status === 'triggered') {
          const result = await timeoutAlarmEvent(alarmEvent.id)
          saveEvent(result.alarm_event)
          if (result.reward) {
            writeGameStorage(GAME_STORAGE_KEYS.dailyWakeReward, result.reward)
          }
        } else if (alarmEvent.status === 'snoozed') {
          const result = await wakeAlarmEvent(alarmEvent.id)
          saveEvent(result.alarm_event)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '更新鬧鐘狀態失敗')
      } finally {
        actionPending.current = false
      }
    }
    void handleDeadline()
  }, [alarmEvent, saveEvent, secondsRemaining])

  useEffect(() => () => {
    stopRinging()
    void audioContext.current?.close()
  }, [stopRinging])

  const startBattle = async () => {
    if (!alarmEvent || isStarting) return
    setIsStarting(true)
    setError('')
    try {
      await startRinging()
      const eventResult = await startAlarmEvent(alarmEvent.id)
      saveEvent(eventResult.alarm_event)
      stopRinging()

      const result = await startGame(alarmEvent.id, 'memory_card')
      writeGameStorage(GAME_STORAGE_KEYS.gameRecord, result.game_record)
      writeGameStorage(GAME_STORAGE_KEYS.memoryCards, result.memory_cards || [])
      writeGameStorage(GAME_STORAGE_KEYS.memoryConfig, result.memory_card_config || null)
      navigate('/game/memory')
    } catch (err) {
      setError(err instanceof Error ? err.message : '啟動記憶遊戲失敗')
    } finally {
      setIsStarting(false)
    }
  }

  if (!alarmEvent) return null

  const isEnded = alarmEvent.status === 'completed' || alarmEvent.status === 'failed'

  return (
    <div style={{ height: '100%', background: 'linear-gradient(to top, #064e3b, #020617)', padding: '30px', display: 'flex', flexDirection: 'column' }}>
      <div className="hud-label" style={{ color: 'var(--danger)' }}>緊急覺醒指令</div>
      <h1 style={{ fontSize: '2.5rem', color: 'var(--danger)', textShadow: '0 0 20px var(--danger)' }}>
        {alarmEvent.status === 'snoozed' ? 'SNOOZED' : alarmEvent.status === 'failed' ? 'FAILED' : 'WAKE UP'}
      </h1>

      <div className="glass-panel" style={{ flex: 1, marginTop: '20px', textAlign: 'center' }}>
        <div style={{ fontSize: '5rem', fontFamily: 'monospace', color: secondsRemaining <= 5 ? 'var(--danger)' : 'var(--primary)' }}>
          {secondsRemaining}
        </div>
        <p>{alarmEvent.status === 'snoozed' ? '距離重新響鈴秒數' : '剩餘反應秒數'}</p>
        <p>貪睡：{alarmEvent.snooze_count}/2 · 遊戲失敗：{alarmEvent.failed_attempts}/2</p>
        {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
      </div>

      {alarmEvent.status === 'triggered' && (
        <button className="game-btn" style={{ marginTop: '20px' }} disabled={isStarting} onClick={startBattle}>
          {isStarting ? '啟動中...' : '開始覺醒挑戰'}
        </button>
      )}
      {isEnded && (
        <button className="game-btn" style={{ marginTop: '20px' }} onClick={() => navigate('/result')}>
          查看結果
        </button>
      )}
    </div>
  )
}

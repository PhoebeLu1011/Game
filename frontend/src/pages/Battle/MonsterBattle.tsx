import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getAlarmEventStatus,
  startAlarmEvent,
  timeoutAlarmEvent,
  wakeAlarmEvent,
  getAlarmSoundAudio,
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
  
  // 音訊播放控制 - 標準傳統鬧鐘版
  const audioContext = useRef<AudioContext | null>(null)
  const alarmAudio = useRef<HTMLAudioElement | null>(null)
  const alarmAudioUrl = useRef<string | null>(null)
  const beepIntervalId = useRef<number | null>(null)
  const ringingRequestId = useRef(0)
  const isStartingRinging = useRef(false)
  const actionPending = useRef(false)
  const alarmEventId = alarmEvent?.id
  const alarmSoundId = alarmEvent?.alarm_sound_id

  const saveEvent = useCallback((event: AlarmEvent) => {
    setAlarmEvent(event)
    writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, event)
  }, [])

  const stopFallbackRinging = useCallback(() => {
    if (beepIntervalId.current) {
      window.clearInterval(beepIntervalId.current)
      beepIntervalId.current = null
    }
    if (audioContext.current) {
      void audioContext.current.close()
      audioContext.current = null
    }
  }, [])

  // 停止鬧鐘
  const stopRinging = useCallback(() => {
    ringingRequestId.current += 1
    isStartingRinging.current = false
    if (alarmAudio.current) {
      alarmAudio.current.pause()
      alarmAudio.current.src = ''
      alarmAudio.current = null
    }
    if (alarmAudioUrl.current) {
      URL.revokeObjectURL(alarmAudioUrl.current)
      alarmAudioUrl.current = null
    }
    stopFallbackRinging()
  }, [stopFallbackRinging])

  const startFallbackRinging = useCallback(async () => {
    if (beepIntervalId.current) return

    try {
      if (!audioContext.current) {
        const AudioContextConstructor = window.AudioContext || (
          window as typeof window & { webkitAudioContext: typeof AudioContext }
        ).webkitAudioContext
        audioContext.current = new AudioContextConstructor()
      }

      if (audioContext.current.state === 'suspended') {
        console.warn('等待使用者點擊頁面以開啟音效')
        return
      }

      const ctx = audioContext.current;

      // 🔔 每 1 秒重複一次循環 (逼逼 ── 停頓)
      beepIntervalId.current = window.setInterval(() => {
        if (!ctx || ctx.state === 'suspended') return

        const now = ctx.currentTime
        const alarmFrequency = 2300 // 經典電子鬧鐘的高頻率 (2.3kHz)，最能刺激大腦醒來

        // --- 第一聲 「逼」 ---
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        osc1.type = 'sine'
        osc1.frequency.value = alarmFrequency
        gain1.gain.setValueAtTime(0.4, now)
        gain1.gain.setValueAtTime(0.4, now + 0.1) // 響 0.1 秒
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12) // 快速切斷
        osc1.connect(gain1)
        gain1.connect(ctx.destination)
        osc1.start(now)
        osc1.stop(now + 0.12)

        // --- 第二聲 「逼」 (間隔 0.15 秒後響起)
        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.type = 'sine'
        osc2.frequency.value = alarmFrequency
        gain2.gain.setValueAtTime(0.4, now + 0.15)
        gain2.gain.setValueAtTime(0.4, now + 0.25) // 響 0.1 秒
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.27) // 快速切斷
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.start(now + 0.15)
        osc2.stop(now + 0.27)

      }, 1000) 

      console.log("標準鬧鐘音效開始播放")
    } catch (err) {
      console.warn('音效啟動失敗，等待使用者點擊頁面', err)
    }
  }, [])

  // 優先播放鬧鐘選定的音檔；讀取或播放失敗時改播內建逼逼聲。
  const startRinging = useCallback(async () => {
    if (alarmAudio.current) {
      try {
        await alarmAudio.current.play()
        return
      } catch {
        stopRinging()
        await startFallbackRinging()
        return
      }
    }
    if (beepIntervalId.current || isStartingRinging.current || !alarmSoundId) return

    isStartingRinging.current = true
    const requestId = ringingRequestId.current
    try {
      const blob = await getAlarmSoundAudio(alarmSoundId)
      if (requestId !== ringingRequestId.current) return

      const objectUrl = URL.createObjectURL(blob)
      const audio = new Audio(objectUrl)
      audio.loop = true
      alarmAudioUrl.current = objectUrl
      alarmAudio.current = audio
      try {
        await audio.play()
        stopFallbackRinging()
      } catch (err) {
        console.warn('等待使用者點擊頁面以播放選定鬧鐘音效', err)
        await startFallbackRinging()
      }
    } catch (err) {
      console.warn('選定鬧鐘音效播放失敗，改用標準逼逼聲', err)
      if (requestId === ringingRequestId.current) {
        stopRinging()
        await startFallbackRinging()
      }
    } finally {
      isStartingRinging.current = false
    }
  }, [alarmSoundId, startFallbackRinging, stopFallbackRinging, stopRinging])

  const tryResumeAudio = async () => {
    if (alarmAudio.current) {
      try {
        await alarmAudio.current.play()
        stopFallbackRinging()
        return
      } catch {
        // Continue to the fallback audio below.
      }
    }
    if (audioContext.current && audioContext.current.state === 'suspended') {
      await audioContext.current.resume()
    }
    if (alarmEvent?.status === 'triggered') {
      void startRinging()
    }
  }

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
      void startRinging()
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
        } else if (alarmEvent.status === 'snoozed') {
          const result = await wakeAlarmEvent(alarmEvent.id)
          saveEvent(result.alarm_event)
        }
      } catch {
        setError('更新鬧鐘狀態失敗')
      } finally {
        actionPending.current = false
      }
    }
    void handleDeadline()
  }, [alarmEvent, saveEvent, secondsRemaining])

  useEffect(() => () => {
    stopRinging()
  }, [stopRinging])

  const startBattle = async () => {
    if (!alarmEvent || isStarting) return
    setIsStarting(true)
    setError('')
    try {
      await tryResumeAudio()
      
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
    <div 
      style={{ height: '100%', background: 'linear-gradient(to top, #064e3b, #020617)', padding: '30px', display: 'flex', flexDirection: 'column' }}
      onClick={tryResumeAudio}
    >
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

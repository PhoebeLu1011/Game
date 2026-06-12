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
  
  // 音訊播放控制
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

  // 停止備援逼逼聲
  const stopFallbackRinging = useCallback(() => {
    if (beepIntervalId.current) {
      window.clearInterval(beepIntervalId.current)
      beepIntervalId.current = null
    }
    if (audioContext.current) {
      // 僅在存在時關閉，避免重複關閉報錯
      if (audioContext.current.state !== 'closed') {
        void audioContext.current.close()
      }
      audioContext.current = null
    }
  }, [])

  // 核心：停止鬧鐘（包含音樂與逼逼聲）
  const stopRinging = useCallback(() => {
    ringingRequestId.current += 1 // 增加 ID，讓正在進行中的 async 播放無效化
    isStartingRinging.current = false
    
    if (alarmAudio.current) {
      alarmAudio.current.pause()
      alarmAudio.current.src = ''
      alarmAudio.current.load() // 強制重置音訊物件
      alarmAudio.current = null
    }
    
    if (alarmAudioUrl.current) {
      URL.revokeObjectURL(alarmAudioUrl.current)
      alarmAudioUrl.current = null
    }
    
    stopFallbackRinging()
  }, [stopFallbackRinging])

  // 播放備援逼逼聲
  const startFallbackRinging = useCallback(async () => {
    if (beepIntervalId.current) return

    try {
      if (!audioContext.current) {
        const AudioContextConstructor = window.AudioContext || (
          window as typeof window & { webkitAudioContext: typeof AudioContext }
        ).webkitAudioContext
        audioContext.current = new AudioContextConstructor()
      }

      const ctx = audioContext.current;
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      beepIntervalId.current = window.setInterval(() => {
        if (!ctx || ctx.state === 'suspended') return

        const now = ctx.currentTime
        const alarmFrequency = 2300 

        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        osc1.type = 'sine'
        osc1.frequency.value = alarmFrequency
        gain1.gain.setValueAtTime(0.4, now)
        gain1.gain.setValueAtTime(0.4, now + 0.1)
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
        osc1.connect(gain1).connect(ctx.destination)
        osc1.start(now)
        osc1.stop(now + 0.12)

        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.type = 'sine'
        osc2.frequency.value = alarmFrequency
        gain2.gain.setValueAtTime(0.4, now + 0.15)
        gain2.gain.setValueAtTime(0.4, now + 0.25)
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.27)
        osc2.connect(gain2).connect(ctx.destination)
        osc2.start(now + 0.15)
        osc2.stop(now + 0.27)
      }, 1000) 
    } catch (err) {
      console.warn('備援音效啟動失敗', err)
    }
  }, [])

  // 核心：播放邏輯（優先播放後端音檔，失敗則跳轉備援）
  const startRinging = useCallback(async () => {
    // 如果已經在響了，不要重複建立
    if (alarmAudio.current || beepIntervalId.current) return

    isStartingRinging.current = true
    const requestId = ringingRequestId.current

    try {
      // 假如沒有設定音效 ID，直接進備援
      if (!alarmSoundId) {
        await startFallbackRinging()
        return
      }

      const blob = await getAlarmSoundAudio(alarmSoundId)
      
      // 如果在抓取過程中，requestId 變了（代表 user 點了開始挑戰），就終止
      if (requestId !== ringingRequestId.current) return

      const objectUrl = URL.createObjectURL(blob)
      const audio = new Audio(objectUrl)
      audio.loop = true
      alarmAudioUrl.current = objectUrl
      alarmAudio.current = audio

      await audio.play()
      stopFallbackRinging()
    } catch (err) {
      console.warn('音檔播放失敗，切換至逼逼聲', err)
      if (requestId === ringingRequestId.current) {
        await startFallbackRinging()
      }
    } finally {
      isStartingRinging.current = false
    }
  }, [alarmSoundId, startFallbackRinging, stopFallbackRinging])

  const tryResumeAudio = async () => {
    // 點擊介面時嘗試喚醒所有可能的播放途徑
    if (audioContext.current && audioContext.current.state === 'suspended') {
      await audioContext.current.resume()
    }
    if (alarmAudio.current) {
      try {
        await alarmAudio.current.play()
      } catch {
        // 音檔失效則進備援
        await startFallbackRinging()
      }
    }
    if (alarmEvent?.status === 'triggered') {
      void startRinging()
    }
  }

  // 同步狀態邏輯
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
    const syncId = window.setInterval(syncStatus, 5_000)
    return () => window.clearInterval(syncId)
  }, [alarmEventId, navigate, saveEvent])

  // 監聽狀態決定是否響鈴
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
    return () => {
      window.clearInterval(tickId)
      // 這很重要：切換狀態或換頁時強制閉嘴
      stopRinging()
    }
  }, [alarmEvent, startRinging, stopRinging])

  // 處理逾時邏輯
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

  // 組件卸載時最後一道防線
  useEffect(() => () => {
    stopRinging()
  }, [stopRinging])

  const startBattle = async () => {
    if (!alarmEvent || isStarting) return
    setIsStarting(true)
    setError('')
    try {
      // 進入遊戲前，先停止響鈴
      stopRinging()
      
      const eventResult = await startAlarmEvent(alarmEvent.id)
      saveEvent(eventResult.alarm_event)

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
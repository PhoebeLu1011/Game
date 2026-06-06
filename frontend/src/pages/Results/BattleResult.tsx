import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import type { AlarmEvent, DailyWakeResult } from '../../models/alarmEvent'
import type { GameRecord } from '../../models/gameRecord'
import { clearGameStorage, GAME_STORAGE_KEYS, readGameStorage } from '../../utils/gameStorage'

export default function BattleResult() {
  const navigate = useNavigate()
  const { refreshProfile } = useAuth()
  const hasRefreshedProfile = useRef(false)
  const alarmEvent = useMemo(() => readGameStorage<AlarmEvent>(GAME_STORAGE_KEYS.alarmEvent), [])
  const memoryResult = useMemo(() => readGameStorage<GameRecord>(GAME_STORAGE_KEYS.memoryResult), [])
  const echoResult = useMemo(() => readGameStorage<GameRecord>(GAME_STORAGE_KEYS.echoResult), [])
  const reward = useMemo(() => readGameStorage<DailyWakeResult>(GAME_STORAGE_KEYS.dailyWakeReward), [])

  useEffect(() => {
    if (hasRefreshedProfile.current) return
    hasRefreshedProfile.current = true
    void refreshProfile().catch(error => console.error('Failed to refresh profile', error))
  }, [refreshProfile])

  const returnToDashboard = () => {
    clearGameStorage()
    navigate('/dashboard')
  }

  const totalScore = (memoryResult?.score || 0) + (echoResult?.score || 0)
  const totalDamage = (memoryResult?.damage || 0) + (echoResult?.damage || 0)
  const isVictory = alarmEvent?.status === 'completed' || (alarmEvent?.monster_hp ?? 1) <= 0

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
      <div className="hud-label">{isVictory ? '覺醒成功' : '今日覺醒失敗'}</div>
      <h1 style={{ fontSize: '4rem', color: isVictory ? 'var(--primary)' : 'var(--danger)', textShadow: `0 0 30px ${isVictory ? 'var(--primary)' : 'var(--danger)'}`, fontWeight: '900' }}>{isVictory ? 'VICTORY' : 'FAILED'}</h1>
      <div className="glass-panel" style={{ width: '100%', marginBottom: '40px' }}>
        <p>你已完成雙重挑戰</p>
        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
          <div><div className="label-sm">SCORE</div><div style={{ fontSize: '1.5rem', color: 'var(--gold)' }}>{totalScore}</div></div>
          <div><div className="label-sm">DAMAGE</div><div style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>{totalDamage}</div></div>
          <div><div className="label-sm">HP</div><div style={{ fontSize: '1.5rem', color: 'var(--danger)' }}>{alarmEvent?.monster_hp ?? '-'}</div></div>
        </div>
      </div>
      {reward && (
        <div className="glass-panel" style={{ width: '100%', marginBottom: '20px' }}>
          <div className="hud-label">每日結算</div>
          <p>EXP +{reward.exp_gained}</p>
          <p>等級 {reward.level_before} → {reward.level_after}</p>
          <p>連勝 {reward.streak_before} → {reward.streak_after}</p>
          <p>隔天難度 {reward.difficulty_before} → {reward.difficulty_after}</p>
        </div>
      )}
      <button className="game-btn" style={{ width: '100%' }} onClick={returnToDashboard}>回到指揮中心</button>
    </div>
  )
}

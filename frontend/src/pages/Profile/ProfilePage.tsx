import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAlarmSounds, getUserAlarms, createAlarm } from '../../api/alarmApi'
import type { AlarmSound } from '../../models/alarmSound'
import type { Alarm } from '../../models/alarm'

function difficultyLabel(value: number) {
  if (value >= 5) return 'MASTER'
  if (value === 4) return 'HARD'
  if (value === 3) return 'NORMAL'
  if (value === 2) return 'EASY'
  return 'VERY EASY'
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, profile, logout, updateProfile, isInitializing } = useAuth()

  const [isEditing, setIsEditing] = useState(false)
  const [newName, setNewName] = useState('')
  const [sounds, setSounds] = useState<AlarmSound[]>([])
  const [isLoadingSounds, setIsLoadingSounds] = useState(true)
  const [activeAlarm, setActiveAlarm] = useState<Alarm | null>(null)

  // 初始化資料
  useEffect(() => {
    if (isInitializing) return
    if (!user || !profile) {
      navigate('/login')
      return
    }
    
    const initData = async () => {
      try {
        const soundRes = await getAlarmSounds()
        if (soundRes.success) setSounds(soundRes.alarm_sounds)

        const alarmList = await getUserAlarms()
        setActiveAlarm(alarmList.find(a => a.is_active) || null)
      } catch (err) {
        console.error('Profile Init Error:', err)
      } finally {
        setIsLoadingSounds(false)
      }
    }
    initData()
  }, [user, profile, isInitializing, navigate])

  // 防止渲染時讀取 null 導致崩潰 (解決你收到的錯誤)
  if (isInitializing || !user || !profile) {
    return (
      <div className="h-full flex items-center justify-center bg-[#020617] text-emerald-400">
        <div className="animate-pulse tracking-widest">CONNECTING TO DATABASE...</div>
      </div>
    )
  }

  const handleUpdateName = async () => {
    if (!newName.trim()) return
    try {
      await updateProfile({ username: newName })
      setIsEditing(false)
      alert('獵人檔案已更新')
    } catch {
      alert('更新失敗')
    }
  }

  const handleStartEditing = () => {
    setNewName(user.username)
    setIsEditing(true)
  }

  const handleApplySound = async (soundId: number) => {
    try {
      if (!activeAlarm) {
        alert('請先在任務中心啟動一個鬧鐘')
        return
      }
      // 因為組長 API 只有 create，我們採「覆蓋策略」
      await createAlarm({
        alarm_time: activeAlarm.alarm_time,
        label: activeAlarm.label,
        alarm_sound_id: soundId,
        is_active: true
      })
      alert('音效已套用至當前任務')
      const updated = await getUserAlarms()
      setActiveAlarm(updated.find(a => a.is_active) || null)
    } catch {
      alert('設定失敗')
    }
  }

  return (
    <div style={{ height: '100%', padding: '25px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} className="bg-[#020617] text-white">
      <header className="mb-4"><div className="hud-label">OPERATOR PROFILE</div></header>

      {/* 使用者資訊 */}
      <div className="glass-panel" style={{ textAlign: 'center', marginBottom: '15px', padding: '15px' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '5px' }}>🦖</div>
        {isEditing ? (
          <div style={{ display: 'flex', gap: '8px' }}>
            <input className="input-field" value={newName} onChange={e => setNewName(e.target.value)} style={{ marginBottom: 0, flex: 1 }} />
            <button className="game-btn profile-save-button" type="button" onClick={handleUpdateName}>儲存</button>
          </div>
        ) : (
          <h2 style={{ margin: '5px 0', fontSize: '1.2rem', color: 'var(--primary)' }} onClick={handleStartEditing}>
            {user.username} <span style={{ fontSize: '0.7rem', opacity: 0.5 }}>[編輯]</span>
          </h2>
        )}
        <div style={{ color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 'bold' }}>LV.{profile.level} ELITE</div>
      </div>

      {/* 數據 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
        <div className="glass-panel" style={{ padding: '10px', textAlign: 'center' }}>
          <div className="label-sm">連勝紀錄</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--gold)' }}>{profile.streak_count} 🔥</div>
        </div>
        <div className="glass-panel" style={{ padding: '10px', textAlign: 'center' }}>
          <div className="label-sm">目前難度</div>
          <div style={{ fontSize: '1rem', fontWeight: 'bold' }}>{difficultyLabel(profile.current_difficulty)}</div>
        </div>
      </div>

      {/* 音效選擇 (內部滑動) */}
      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', marginBottom: '15px', minHeight: 0 }}>
        <div className="hud-label" style={{ marginBottom: '10px' }}>音效庫解鎖狀態</div>
        <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {isLoadingSounds ? <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>同步中...</p> : sounds.map(sound => {
            const isUnlocked = profile.level >= sound.unlock_level
            const isUsing = activeAlarm?.alarm_sound_id === sound.id
            return (
              <div key={sound.id} style={{ 
                padding: '12px', borderRadius: '10px', border: '1px solid',
                borderColor: isUsing ? 'var(--primary)' : isUnlocked ? 'rgba(16,185,129,0.3)' : '#334155',
                background: isUsing ? 'rgba(16,185,129,0.2)' : 'rgba(0,0,0,0.2)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: isUnlocked ? 1 : 0.5
              }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{sound.name}</span>
                  {!isUnlocked && <span style={{ fontSize: '0.65rem', color: 'var(--danger)' }}>LV.{sound.unlock_level} 解鎖</span>}
                </div>
                {isUnlocked && !isUsing && (
                  <button className="game-btn" style={{ padding: '4px 10px', fontSize: '0.6rem' }} onClick={() => handleApplySound(sound.id)}>套用</button>
                )}
                {isUsing && <span style={{ fontSize: '0.65rem', color: 'var(--primary)' }}>ACTIVE</span>}
              </div>
            )
          })}
        </div>
      </div>

      <button style={{ background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.8rem', marginBottom: '15px' }} onClick={logout}>
        登出系統
      </button>

      <footer style={{ display: 'flex', justifyContent: 'space-around', padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ color: 'var(--text-dim)', cursor: 'pointer', fontSize: '0.9rem' }} onClick={() => navigate('/dashboard')}>任務時間</div>
        <div style={{ color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.9rem' }}>個人檔案</div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--primary); border-radius: 10px; }
      `}</style>
    </div>
  )
}

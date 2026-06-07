import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function difficultyLabel(value: number) {
  if (value >= 5) return 'MASTER'
  if (value === 4) return 'HARD'
  if (value === 3) return 'NORMAL'
  if (value === 2) return 'EASY'
  return 'VERY EASY'
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, profile, logout } = useAuth()

  useEffect(() => {
    if (!user || !profile) {
      navigate('/login')
    }
  }, [user, profile, navigate])

  if (!user || !profile) {
    return null
  }

  const expPercent = Math.max(0, Math.min(profile.exp, 100))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ height: '100%', padding: '25px', display: 'flex', flexDirection: 'column' }}>
      <header style={{ marginBottom: '20px' }}>
        <div className="hud-label">獵人檔案系統</div>
      </header>

      <div className="glass-panel" style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div style={{ fontSize: '4rem', marginBottom: '10px' }}>🦖</div>
        <h2 style={{ margin: 0, letterSpacing: '2px', color: 'var(--primary)' }}>{user.username}</h2>
        <div style={{ color: 'var(--gold)', fontWeight: 'bold' }}>RANK: ELITE (LV.{profile.level})</div>
        <div style={{ marginTop: '8px', color: 'var(--text-dim)', fontSize: '0.85rem' }}>{user.email}</div>
      </div>

      <div className="glass-panel" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '8px' }}>
          <span>同步進度 (EXP)</span>
          <span>{profile.exp}</span>
        </div>
        <div style={{ height: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '5px', overflow: 'hidden', border: '1px solid var(--primary)' }}>
          <div style={{ width: `${expPercent}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), #a5f3fc)' }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="hud-label">連勝天數</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--gold)' }}>{profile.streak_count}</div>
        </div>
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="hud-label">當前難度</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginTop: '10px' }}>{difficultyLabel(profile.current_difficulty)}</div>
        </div>
      </div>

      <div className="glass-panel" style={{ marginTop: '15px', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
        <div>Story 狀態：{profile.has_seen_story ? '已完成初始任務' : '尚未完成初始任務'}</div>
        <div>最後更新：{profile.updated_at ?? '尚無紀錄'}</div>
      </div>

      <button
        style={{ marginTop: 'auto', background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px', borderRadius: '10px', fontWeight: 'bold' }}
        onClick={handleLogout}
      >
        登出
      </button>

      <footer style={{ display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: '20px' }}>
        <div style={{ color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>攔截任務</div>
        <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>個人檔案</div>
      </footer>
    </div>
  )
}

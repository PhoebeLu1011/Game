import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function StoryPage() {
  const navigate = useNavigate()
  const { user, profile, completeStory } = useAuth()

  const [errorMsg, setErrorMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }

    if (profile?.has_seen_story) {
      navigate('/dashboard')
    }
  }, [user, profile, navigate])

  const handleStart = async () => {
    setErrorMsg('')

    try {
      setIsSubmitting(true)
      await completeStory()
      navigate('/dashboard')
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '更新任務狀態失敗')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ height: '100%', padding: '40px 30px', display: 'flex', flexDirection: 'column', background: 'linear-gradient(to bottom, #020617, #064e3b)' }}>
      <div className="hud-label">MISSION BRIEFING</div>
      <div className="glass-panel" style={{ flex: 1, marginTop: '20px', lineHeight: '1.8' }}>
        <h3 style={{ color: 'var(--primary)' }}>偵測到巨大能量波...</h3>
        <p>你已墜入「覺醒邊境」。深綠色的影之怪獸 <strong>哥吉拉</strong> 正試圖吞噬你的清醒意識。</p>
        <p>唯有修復破碎的記憶，並在聲納引導下逃離這場夢境海溝，現實的大門才會開啟。</p>
        <div style={{ textAlign: 'center', marginTop: '30px', fontSize: '5rem', opacity: 0.3 }}>🦖</div>
      </div>

      {errorMsg && (
        <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: '16px' }}>{errorMsg}</p>
      )}

      <button className="game-btn" style={{ marginTop: '30px' }} onClick={handleStart} disabled={isSubmitting}>
        {isSubmitting ? '同步任務中...' : '接受任務 ➔'}
      </button>
    </div>
  )
}

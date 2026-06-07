import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMsg('')

    if (!email.trim() || !password) {
      setErrorMsg('請輸入 Email 和密碼')
      return
    }

    try {
      setIsSubmitting(true)
      const profile = await login({ email, password })

      if (profile.has_seen_story) {
        navigate('/dashboard')
      } else {
        navigate('/story')
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '登入失敗，請稍後再試')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px' }}>
      <form className="glass-panel" style={{ textAlign: 'center' }} onSubmit={handleSubmit}>
        <div style={{ fontSize: '4rem', marginBottom: '10px' }}>🦖</div>
        <div className="hud-label">COGNITIVE LINK</div>
        <h1 style={{ fontSize: '1.8rem', margin: '0 0 30px 0', letterSpacing: '2px' }}>WAKE-UP QUEST</h1>

        <input
          className="input-field"
          type="email"
          placeholder="獵人 ID (Email)"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />

        <input
          className="input-field"
          type="password"
          placeholder="存取密鑰 (Password)"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />

        {errorMsg && (
          <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: 0 }}>{errorMsg}</p>
        )}

        <button className="game-btn" style={{ width: '100%' }} type="submit" disabled={isSubmitting}>
          {isSubmitting ? '連結中...' : '初始化連結'}
        </button>

        <p style={{ marginTop: '20px', fontSize: '0.8rem', color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/register')}>
          還沒有帳號？ <span style={{ color: 'var(--primary)' }}>建立獵人檔案</span>
        </p>
      </form>
    </div>
  )
}

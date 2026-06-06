import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMsg('')

    if (!username.trim() || !email.trim() || !password) {
      setErrorMsg('請填寫使用者名稱、Email 和密碼')
      return
    }

    if (password.length < 6) {
      setErrorMsg('密碼至少需要 6 碼')
      return
    }

    if (password !== confirmPassword) {
      setErrorMsg('兩次輸入的密碼不一致')
      return
    }

    try {
      setIsSubmitting(true)
      await register({ username, email, password })
      navigate('/story')
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '註冊失敗，請稍後再試')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px' }}>
      <form className="glass-panel" style={{ textAlign: 'center' }} onSubmit={handleSubmit}>
        <div className="hud-label">NEW OPERATOR</div>
        <h1 style={{ fontSize: '1.8rem', margin: '10px 0 30px 0' }}>建立獵人檔案</h1>

        <input
          className="input-field"
          type="text"
          placeholder="使用者名稱"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
        />

        <input
          className="input-field"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />

        <input
          className="input-field"
          type="password"
          placeholder="密鑰"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
        />

        <input
          className="input-field"
          type="password"
          placeholder="再次輸入密鑰"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />

        {errorMsg && (
          <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: 0 }}>{errorMsg}</p>
        )}

        <button className="game-btn" style={{ width: '100%' }} type="submit" disabled={isSubmitting}>
          {isSubmitting ? '建立中...' : '註冊並登入'}
        </button>

        <p style={{ marginTop: '20px', fontSize: '0.8rem', color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/login')}>
          已有帳號？ <span style={{ color: 'var(--primary)' }}>立即返回</span>
        </p>
      </form>
    </div>
  )
}

import { useNavigate } from 'react-router-dom';

export default function Register() {
  const navigate = useNavigate();
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px' }}>
      <div className="glass-panel" style={{ textAlign: 'center' }}>
        <div className="hud-label">NEW OPERATOR</div>
        <h1 style={{ fontSize: '1.8rem', margin: '10px 0 30px 0' }}>建立獵人檔案</h1>
        <input className="input-field" type="text" placeholder="使用者名稱" />
        <input className="input-field" type="email" placeholder="Email" />
        <input className="input-field" type="password" placeholder="密鑰" />
        <button className="game-btn" style={{ width: '100%' }} onClick={() => navigate('/login')}>註冊並登入</button>
        <p style={{ marginTop: '20px', fontSize: '0.8rem', color: 'var(--text-dim)' }} onClick={() => navigate('/login')}>
          已有帳號？ <span style={{ color: 'var(--primary)' }}>立即返回</span>
        </p>
      </div>
    </div>
  );
}
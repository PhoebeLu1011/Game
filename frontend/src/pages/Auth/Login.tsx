import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = () => {
    localStorage.setItem('isLoggedIn', 'true');
    navigate('/story');
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px' }}>
      <div className="glass-panel" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '4rem', marginBottom: '10px' }}>🦖</div>
        <div className="hud-label">COGNITIVE LINK</div>
        <h1 style={{ fontSize: '1.8rem', margin: '0 0 30px 0', letterSpacing: '2px' }}>WAKE-UP QUEST</h1>
        <input className="input-field" type="email" placeholder="獵人 ID (Email)" />
        <input className="input-field" type="password" placeholder="存取密鑰 (Password)" />
        <button className="game-btn" style={{ width: '100%' }} onClick={handleLogin}>初始化連結</button>
      </div>
    </div>
  );
}
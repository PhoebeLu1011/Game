import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const navigate = useNavigate();
  // 模擬組長型別數據
  const stats = { level: 12, exp: 65, streak: 7, difficulty: "MASTER" };

  return (
    <div style={{ height: '100%', padding: '25px', display: 'flex', flexDirection: 'column' }}>
      <header style={{ marginBottom: '20px' }}>
        <div className="hud-label">獵人檔案系統</div>
      </header>
      
      <div className="glass-panel" style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div style={{ fontSize: '4rem', marginBottom: '10px' }}>🦖</div>
        <h2 style={{ margin: 0, letterSpacing: '2px', color: 'var(--primary)' }}>HUNTER_JEREM</h2>
        <div style={{ color: 'var(--gold)', fontWeight: 'bold' }}>RANK: ELITE (LV.{stats.level})</div>
      </div>

      <div className="glass-panel" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '8px' }}>
          <span>同步進度 (EXP)</span>
          <span>{stats.exp}%</span>
        </div>
        <div style={{ height: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '5px', overflow: 'hidden', border: '1px solid var(--primary)' }}>
          <div style={{ width: `${stats.exp}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), #a5f3fc)' }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="hud-label">連勝天數</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--gold)' }}>{stats.streak}</div>
        </div>
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <div className="hud-label">當前難度</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginTop: '10px' }}>{stats.difficulty}</div>
        </div>
      </div>

      <button 
        style={{ marginTop: 'auto', background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px', borderRadius: '10px', fontWeight: 'bold' }}
        onClick={() => { localStorage.clear(); window.location.href = '/'; }}
      >
        登出
      </button>

      <footer style={{ display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: '20px' }}>
        <div style={{ color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>攔截任務</div>
        <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>個人檔案</div>
      </footer>
    </div>
  );
}
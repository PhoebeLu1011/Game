import { useNavigate } from 'react-router-dom';

export default function BattleFailure() {
  const navigate = useNavigate();

  return (
    <div style={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: '30px', 
      textAlign: 'center',
      background: 'linear-gradient(to bottom, #450a0a, #020617)' // 深紅漸層
    }}>
      {/* 閃爍警報標籤 */}
      <div className="hud-label" style={{ color: 'var(--danger)', animation: 'blink 0.5s infinite' }}>
        ⚠️ CRITICAL FAILURE ⚠️
      </div>
      
      <h1 style={{ 
        fontSize: '4rem', 
        color: 'var(--danger)', 
        margin: '10px 0', 
        textShadow: '0 0 20px var(--danger)', 
        fontWeight: '900',
        fontStyle: 'italic'
      }}>DEFEAT</h1>
      
      <div className="glass-panel" style={{ width: '100%', marginBottom: '40px', border: '1px solid var(--danger)' }}>
        <p style={{ color: '#fca5a5' }}>意識連結已中斷</p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '10px' }}>
          怪獸完全甦醒了。系統將在 10 分鐘後強制重啟二次攔截協議。
        </p>
      </div>
      
      <button className="game-btn" 
        style={{ width: '100%', background: 'none', border: '1px solid #fff' }} 
        onClick={() => navigate('/dashboard')}
      >
        撤回指揮中心
      </button>

      <style>{`
        @keyframes blink { 
          0%, 100% { opacity: 1; } 
          50% { opacity: 0.3; } 
        }
      `}</style>
    </div>
  );
}
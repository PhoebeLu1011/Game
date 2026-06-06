import { useNavigate } from 'react-router-dom';

export default function BattleResult() {
  const navigate = useNavigate();
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
      <div className="hud-label">覺醒成功</div>
      <h1 style={{ fontSize: '4rem', color: 'var(--primary)', textShadow: '0 0 30px var(--primary)', fontWeight: '900' }}>VICTORY</h1>
      <div className="glass-panel" style={{ width: '100%', marginBottom: '40px' }}>
        <p>你已成功擊退哥吉拉，奪回清醒主權。</p>
        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
          <div><div className="label-sm">EXP</div><div style={{ fontSize: '1.5rem', color: 'var(--gold)' }}>+150</div></div>
          <div><div className="label-sm">連勝</div><div style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>+1</div></div>
        </div>
      </div>
      <button className="game-btn" style={{ width: '100%' }} onClick={() => navigate('/dashboard')}>回到指揮中心</button>
    </div>
  );
}
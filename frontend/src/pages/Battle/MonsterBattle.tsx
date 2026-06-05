import { useNavigate } from 'react-router-dom';

export default function MonsterBattle() {
  const navigate = useNavigate();
  
  const startBattle = () => {
    localStorage.setItem('monster_hp', '100'); // 初始化戰鬥血量
    navigate('/game/memory');
  };

  return (
    <div style={{ height: '100%', background: 'linear-gradient(to top, #064e3b, #020617)', padding: '30px', display: 'flex', flexDirection: 'column' }}>
      <div className="hud-label" style={{ color: 'var(--danger)' }}>⚠ 緊急攔截指令</div>
      <h1 style={{ fontSize: '2.5rem', color: 'var(--danger)', textShadow: '0 0 20px var(--danger)' }}>GODZILLA</h1>
      
      <div className="glass-panel" style={{ flex: 1, marginTop: '20px', lineHeight: '1.6', fontSize: '0.9rem' }}>
        <p style={{ color: 'var(--primary)', fontWeight: 'bold' }}>[ 戰術目標 ]</p>
        <p>1. 完成「記憶重組」以削弱怪獸外殼 (-50% HP)</p>
        <p>2. 執行「深海潛行」以擊中核心點 (DEFEAT)</p>
        <p style={{ marginTop: '20px', color: '#fbbf24' }}>⚠ 警告：必須在 10 分鐘內完成雙重挑戰，否則怪獸將完全甦醒並觸發二次警報。</p>
      </div>

      <button className="game-btn" style={{ marginTop: '20px' }} onClick={startBattle}>啟動連結</button>
    </div>
  );
}
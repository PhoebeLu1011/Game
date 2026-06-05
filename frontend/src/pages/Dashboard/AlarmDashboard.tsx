import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AlarmDashboard() {
  const navigate = useNavigate();
  const [alarms, setAlarms] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempTime, setTempTime] = useState("07:30");
  const [tempLabel, setTempLabel] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem('user_alarms');
    if (saved) {
      setAlarms(JSON.parse(saved).sort((a: any, b: any) => a.time.localeCompare(b.time)));
    }
  }, []);

  const handleAdd = () => {
    const newList = [...alarms, { id: Date.now(), time: tempTime, label: tempLabel || "攔截任務" }]
      .sort((a: any, b: any) => a.time.localeCompare(b.time));
    setAlarms(newList);
    localStorage.setItem('user_alarms', JSON.stringify(newList));
    setIsModalOpen(false);
    setTempLabel("");
  };

  const handleDelete = (id: number) => {
    const newList = alarms.filter(a => a.id !== id);
    setAlarms(newList);
    localStorage.setItem('user_alarms', JSON.stringify(newList));
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div className="hud-label">攔截指揮中心</div>
        <div onClick={() => navigate('/profile')} style={{ cursor: 'pointer', fontSize: '1.2rem' }}>🦖</div>
      </header>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {alarms.map(a => (
          <div key={a.id} className="glass-panel" style={{ borderLeft: '4px solid var(--primary)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div onClick={() => navigate('/battle')} style={{ cursor: 'pointer', flex: 1 }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', fontFamily: 'monospace', lineHeight: 1 }}>{a.time}</div>
              <div style={{ color: 'var(--primary)', fontSize: '0.75rem', marginTop: '5px' }}>{a.label}</div>
            </div>
            {/* 修正：直接給予顏色碼 #ef4444 防止報錯 */}
            <button onClick={() => handleDelete(a.id)} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '1.2rem', cursor: 'pointer', padding: '10px' }}>✕</button>
          </div>
        ))}
        <button onClick={() => setIsModalOpen(true)} style={{ width: '100%', padding: '15px', background: 'none', border: '1px dashed var(--primary)', color: 'var(--primary)', borderRadius: '10px', marginTop: '10px', fontWeight: 'bold' }}>+ 新增任務座標</button>
      </div>

      <footer style={{ display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: '10px' }}>
        <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>攔截任務</div>
        <div style={{ color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/profile')}>個人檔案</div>
      </footer>

      {isModalOpen && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.95)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '85%' }}>
            <h3 style={{ textAlign: 'center', color: 'var(--primary)', marginBottom: '20px' }}>設定覺醒時間</h3>
            <div style={{ position: 'relative', marginBottom: '20px' }}>
              <input type="time" value={tempTime} onChange={(e) => setTempTime(e.target.value)} style={{ width: '100%', fontSize: '2.5rem', background: '#000', color: 'var(--primary)', border: '2px solid var(--primary)', padding: '10px', textAlign: 'center', borderRadius: '12px' }} />
              <div style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--primary)', pointerEvents: 'none', fontSize: '0.8rem' }}>▼</div>
            </div>
            <input className="input-field" placeholder="標籤 (例如：擊敗哥吉拉)" value={tempLabel} onChange={(e) => setTempLabel(e.target.value)} />
            <button className="game-btn" style={{ width: '100%' }} onClick={handleAdd}>確認新增</button>
            <button style={{ width: '100%', background: 'none', color: '#fff', border: 'none', marginTop: '15px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>取消</button>
          </div>
        </div>
      )}
    </div>
  );
}
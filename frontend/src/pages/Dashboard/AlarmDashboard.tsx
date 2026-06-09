import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Alarm } from '../../models/alarm'
import {
  activateAlarm,
  createAlarm,
  deactivateAlarm,
  deleteAlarm,
  getUserAlarms,
  triggerAlarm,
} from '../../api/alarmApi'
import { clearGameStorage, GAME_STORAGE_KEYS, writeGameStorage } from '../../utils/gameStorage'

// 格式化時間 (HH:mm)
function formatTime(value: string) {
  return value?.slice(0, 5) || '--:--'
}

export default function AlarmDashboard() {
  const navigate = useNavigate()
  const [alarms, setAlarms] = useState<Alarm[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  // 彈窗狀態：只保留時間與標籤
  const [tempTime, setTempTime] = useState('07:30')
  const [tempLabel, setTempLabel] = useState('')

  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadAlarms = async () => {
    setIsLoading(true)
    try {
      const data = await getUserAlarms()
      // 依時間排序
      setAlarms(data.sort((a, b) => a.alarm_time.localeCompare(b.alarm_time)))
    } catch (err) {
      setError('讀取失敗')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadAlarms() }, [])

  const handleAdd = async () => {
    setError('')
    try {
      await createAlarm({
        alarm_time: tempTime,
        label: tempLabel || '攔截任務',
        is_active: true,
      })
      setIsModalOpen(false)
      setTempLabel('')
      await loadAlarms()
    } catch (err) {
      setError('新增失敗')
    }
  }

  const handleDelete = async (id: number) => {
    try { await deleteAlarm(id); await loadAlarms(); } catch (err) { setError('刪除失敗') }
  }

  const handleToggleActive = async (alarm: Alarm) => {
    try {
      if (alarm.is_active) await deactivateAlarm(alarm.id)
      else await activateAlarm(alarm.id)
      await loadAlarms()
    } catch (err) { setError('更新失敗') }
  }

  const handleStartBattle = async (alarm: Alarm) => {
    try {
      clearGameStorage()
      const alarmEvent = await triggerAlarm(alarm.id)
      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, alarmEvent)
      navigate('/battle')
    } catch (err) { setError('啟動失敗') }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div className="hud-label">任務指揮中心</div>
        <div onClick={() => navigate('/profile')} style={{ cursor: 'pointer', fontSize: '1.2rem' }}>🦖</div>
      </header>

      {error && <div style={{ color: '#ef4444', marginBottom: '10px', fontSize: '0.8rem' }}>{error}</div>}

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {alarms.map(alarm => (
          <div key={alarm.id} className="glass-panel" style={{ borderLeft: `4px solid ${alarm.is_active ? 'var(--primary)' : '#475569'}`, marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div onClick={() => handleStartBattle(alarm)} style={{ cursor: 'pointer', flex: 1 }}>
              <div style={{ fontSize: '2.5rem', fontWeight: '900', fontFamily: 'monospace', lineHeight: 1 }}>{formatTime(alarm.alarm_time)}</div>
              <div style={{ color: alarm.is_active ? 'var(--primary)' : 'var(--text-dim)', fontSize: '0.75rem', marginTop: '5px' }}>
                {alarm.label || '攔截任務'} · {alarm.is_active ? '運作中' : '已關閉'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <button onClick={() => handleToggleActive(alarm)} style={{ background: 'none', border: 'none', color: alarm.is_active ? 'var(--primary)' : '#475569', fontSize: '0.8rem', fontWeight: 'bold' }}>
                {alarm.is_active ? 'ON' : 'OFF'}
              </button>
              <button onClick={() => handleDelete(alarm.id)} style={{ background: 'none', border: 'none', color: '#ef4444', marginLeft: '10px', fontSize: '1.1rem' }}>✕</button>
            </div>
          </div>
        ))}

        <button onClick={() => setIsModalOpen(true)} style={{ width: '100%', padding: '15px', background: 'none', border: '1px dashed var(--primary)', color: 'var(--primary)', borderRadius: '12px', marginTop: '10px', fontWeight: 'bold' }}>+ 新增任務座標</button>
      </div>

      <footer style={{ display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>任務時間</div>
        <div style={{ color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => navigate('/profile')}>個人檔案</div>
      </footer>

      {/* --- 新增視窗 --- */}
      {isModalOpen && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(2, 6, 23, 0.98)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '85%', maxWidth: '350px' }}>
            <h2 style={{ textAlign: 'center', color: 'var(--primary)', marginBottom: '25px' }}>設定攔截時間</h2>
            
            <div className="label-sm" style={{ marginBottom: '8px' }}>選擇時間</div>
            <div style={{ position: 'relative', marginBottom: '20px', display: 'flex', alignItems: 'center' }}>
              <input 
                type="time" 
                value={tempTime} 
                onChange={(e) => setTempTime(e.target.value)} 
                style={{ width: '100%', fontSize: '2.5rem', background: '#000', color: 'var(--primary)', border: '2px solid var(--primary)', padding: '10px', textAlign: 'center', borderRadius: '12px', fontFamily: 'monospace' }} 
              />
              <div style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--primary)', pointerEvents: 'none', fontSize: '0.8rem' }}>▼</div>
            </div>

            <div className="label-sm" style={{ marginBottom: '8px' }}>任務標籤</div>
            <input className="input-field" placeholder="標籤名稱" value={tempLabel} onChange={(e) => setTempLabel(e.target.value)} />
            
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button className="game-btn" style={{ flex: 1, background: '#334155' }} onClick={() => setIsModalOpen(false)}>取消</button>
              <button className="game-btn" style={{ flex: 1 }} onClick={handleAdd}>確認新增</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
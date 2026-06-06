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

function formatTime(value: string) {
  return value?.slice(0, 5) || '--:--'
}

export default function AlarmDashboard() {
  const navigate = useNavigate()
  const [alarms, setAlarms] = useState<Alarm[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [tempTime, setTempTime] = useState('07:30')
  const [tempLabel, setTempLabel] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadAlarms = async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await getUserAlarms()
      setAlarms(data.sort((a, b) => a.alarm_time.localeCompare(b.alarm_time)))
    } catch (err) {
      setError(err instanceof Error ? err.message : '讀取鬧鐘失敗')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    getUserAlarms()
      .then(data => setAlarms(data.sort((a, b) => a.alarm_time.localeCompare(b.alarm_time))))
      .catch(err => setError(err instanceof Error ? err.message : '讀取鬧鐘失敗'))
      .finally(() => setIsLoading(false))
  }, [])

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
      setError(err instanceof Error ? err.message : '新增鬧鐘失敗')
    }
  }

  const handleDelete = async (id: number) => {
    setError('')
    try {
      await deleteAlarm(id)
      await loadAlarms()
    } catch (err) {
      setError(err instanceof Error ? err.message : '刪除鬧鐘失敗')
    }
  }

  const handleToggleActive = async (alarm: Alarm) => {
    setError('')
    try {
      if (alarm.is_active) await deactivateAlarm(alarm.id)
      else await activateAlarm(alarm.id)
      await loadAlarms()
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新鬧鐘狀態失敗')
    }
  }

  const handleStartBattle = async (alarm: Alarm) => {
    setError('')
    try {
      if (!alarm.is_active) {
        await activateAlarm(alarm.id)
      }
      clearGameStorage()
      const alarmEvent = await triggerAlarm(alarm.id)
      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, alarmEvent)
      navigate('/battle', { state: { alarmEvent } })
    } catch (err) {
      setError(err instanceof Error ? err.message : '啟動戰鬥失敗')
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div className="hud-label">攔截指揮中心</div>
        <div onClick={() => navigate('/profile')} style={{ cursor: 'pointer', fontSize: '1.2rem' }}>🦖</div>
      </header>

      {error && <div style={{ color: '#ef4444', marginBottom: '12px', fontSize: '0.85rem' }}>{error}</div>}
      {isLoading && <div style={{ color: 'var(--text-dim)', marginBottom: '12px' }}>讀取中...</div>}

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {alarms.map(alarm => (
          <div key={alarm.id} className="glass-panel" style={{ borderLeft: `4px solid ${alarm.is_active ? 'var(--primary)' : '#475569'}`, marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div onClick={() => handleStartBattle(alarm)} style={{ cursor: 'pointer', flex: 1 }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', fontFamily: 'monospace', lineHeight: 1 }}>{formatTime(alarm.alarm_time)}</div>
              <div style={{ color: alarm.is_active ? 'var(--primary)' : 'var(--text-dim)', fontSize: '0.75rem', marginTop: '5px' }}>
                {alarm.label || '攔截任務'} · 每日 · {alarm.is_active ? '已啟動' : '未啟動'}
              </div>
            </div>
            <button onClick={() => handleToggleActive(alarm)} style={{ background: 'none', border: 'none', color: alarm.is_active ? 'var(--primary)' : '#94a3b8', fontSize: '1.1rem', cursor: 'pointer', padding: '10px' }}>
              {alarm.is_active ? 'ON' : 'OFF'}
            </button>
            <button onClick={() => handleDelete(alarm.id)} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '1.2rem', cursor: 'pointer', padding: '10px' }}>✕</button>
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
            <input type="time" value={tempTime} onChange={(e) => setTempTime(e.target.value)} style={{ width: '100%', fontSize: '2.5rem', background: '#000', color: 'var(--primary)', border: '2px solid var(--primary)', padding: '10px', textAlign: 'center', borderRadius: '12px', marginBottom: '20px' }} />
            <input className="input-field" placeholder="標籤（例如：擊敗怪獸）" value={tempLabel} onChange={(e) => setTempLabel(e.target.value)} />
            <button className="game-btn" style={{ width: '100%' }} onClick={handleAdd}>確認新增</button>
            <button style={{ width: '100%', background: 'none', color: '#fff', border: 'none', marginTop: '15px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>取消</button>
          </div>
        </div>
      )}
    </div>
  )
}

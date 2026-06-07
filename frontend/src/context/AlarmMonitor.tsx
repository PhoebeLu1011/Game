import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { triggerDueAlarm } from '../api/alarmApi'
import { storeDetectedAlarmEvent } from '../utils/gameStorage'
import { useAuth } from './AuthContext'

const CHECK_INTERVAL_MS = 15_000

export function AlarmMonitor() {
  const { isAuthenticated, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const checking = useRef(false)

  useEffect(() => {
    if (!isAuthenticated || !profile?.has_seen_story) return

    const checkDueAlarm = async () => {
      if (checking.current) return
      checking.current = true
      try {
        const alarmEvent = await triggerDueAlarm()
        if (!alarmEvent) return

        storeDetectedAlarmEvent(alarmEvent)
        if (!location.pathname.startsWith('/game/')) {
          navigate('/battle')
        }
      } catch (error) {
        console.error('Alarm monitor failed', error)
      } finally {
        checking.current = false
      }
    }

    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') void checkDueAlarm()
    }

    void checkDueAlarm()
    const intervalId = window.setInterval(() => void checkDueAlarm(), CHECK_INTERVAL_MS)
    window.addEventListener('focus', checkDueAlarm)
    window.addEventListener('online', checkDueAlarm)
    document.addEventListener('visibilitychange', checkWhenVisible)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', checkDueAlarm)
      window.removeEventListener('online', checkDueAlarm)
      document.removeEventListener('visibilitychange', checkWhenVisible)
    }
  }, [isAuthenticated, location.pathname, navigate, profile?.has_seen_story])

  return null
}

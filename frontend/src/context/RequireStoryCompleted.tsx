import { Navigate } from 'react-router-dom'
import type { ReactElement } from 'react'
import { useAuth } from './AuthContext'

export function RequireStoryCompleted({ children }: { children: ReactElement }) {
  const { isAuthenticated, isInitializing, profile } = useAuth()

  if (isInitializing) {
    return null
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!profile?.has_seen_story) {
    return <Navigate to="/story" replace />
  }

  return children
}

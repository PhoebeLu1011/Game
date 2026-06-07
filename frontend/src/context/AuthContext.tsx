import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../api/authApi'
import * as profileApi from '../api/profileApi'
import { AUTH_TOKEN_KEY } from '../api/apiClient'
import type { LoginPayload, RegisterPayload, User } from '../models/user'
import type { UpdateProfilePayload, UserProfile } from '../models/userProfile'

type AuthContextValue = {
  user: User | null
  profile: UserProfile | null
  isInitializing: boolean
  isAuthenticated: boolean
  login: (payload: LoginPayload) => Promise<UserProfile>
  register: (payload: RegisterPayload) => Promise<UserProfile>
  logout: () => void
  refreshProfile: () => Promise<UserProfile | null>
  updateProfile: (payload: UpdateProfilePayload) => Promise<UserProfile>
  completeStory: () => Promise<UserProfile>
}

const AUTH_USER_KEY = 'auth_user'
const AUTH_PROFILE_KEY = 'auth_profile'

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function writeAuthStorage(user: User, profile: UserProfile, accessToken: string) {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
  localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(profile))
  localStorage.setItem(AUTH_TOKEN_KEY, accessToken)

  // 清掉舊版假登入殘留，避免狀態互相打架。
  localStorage.removeItem('isLoggedIn')
  localStorage.removeItem('hasSeenStory')
}

function clearAuthStorage() {
  localStorage.removeItem(AUTH_USER_KEY)
  localStorage.removeItem(AUTH_PROFILE_KEY)
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem('isLoggedIn')
  localStorage.removeItem('hasSeenStory')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialAccessToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY))
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(initialAccessToken)
  const [isInitializing, setIsInitializing] = useState(Boolean(initialAccessToken))

  useEffect(() => {
    const token = initialAccessToken
    let cancelled = false

    if (!token) {
      return
    }

    const validateStoredSession = async () => {
      try {
        const result = await authApi.getCurrentSession()

        if (!result.success) {
          throw new Error(result.message)
        }

        if (!cancelled) {
          setUser(result.user)
          setProfile(result.profile)
          writeAuthStorage(result.user, result.profile, token)
        }
      } catch {
        if (!cancelled) {
          setUser(null)
          setProfile(null)
          setAccessToken(null)
          clearAuthStorage()
        }
      } finally {
        if (!cancelled) {
          setIsInitializing(false)
        }
      }
    }

    void validateStoredSession()

    return () => {
      cancelled = true
    }
  }, [initialAccessToken])

  const value = useMemo<AuthContextValue>(() => {
    const saveSession = (nextUser: User, nextProfile: UserProfile, accessToken: string) => {
      setUser(nextUser)
      setProfile(nextProfile)
      setAccessToken(accessToken)
      writeAuthStorage(nextUser, nextProfile, accessToken)
    }

    return {
      user,
      profile,
      isInitializing,
      isAuthenticated: !isInitializing && Boolean(user && profile && accessToken),

      async login(payload: LoginPayload) {
        const result = await authApi.login(payload)

        if (!result.success) {
          throw new Error(result.message)
        }

        saveSession(result.user, result.profile, result.access_token)
        return result.profile
      },

      async register(payload: RegisterPayload) {
        const result = await authApi.register(payload)

        if (!result.success) {
          throw new Error(result.message)
        }

        saveSession(result.user, result.profile, result.access_token)
        return result.profile
      },

      logout() {
        setUser(null)
        setProfile(null)
        setAccessToken(null)
        clearAuthStorage()
      },

      async refreshProfile() {
        if (!user) return null

        const result = await profileApi.getProfile()

        if (!result.success) {
          throw new Error(result.message)
        }

        setProfile(result.profile)
        localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(result.profile))
        return result.profile
      },

      async updateProfile(payload: UpdateProfilePayload) {
        if (!user) {
          throw new Error('Please login first')
        }

        const result = await profileApi.updateProfile(payload)

        if (!result.success) {
          throw new Error(result.message)
        }

        setUser(result.user)
        setProfile(result.profile)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(result.user))
        localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(result.profile))
        return result.profile
      },

      async completeStory() {
        if (!user) {
          throw new Error('Please login first')
        }

        const result = await profileApi.completeStory()

        if (!result.success) {
          throw new Error(result.message)
        }

        setProfile(result.profile)
        localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(result.profile))
        return result.profile
      },
    }
  }, [user, profile, accessToken, isInitializing])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}

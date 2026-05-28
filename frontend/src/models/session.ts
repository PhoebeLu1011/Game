import type { User } from './user'
import type { UserProfile } from './userProfile'

export interface UserSession {
  user: User
  profile: UserProfile
}

export interface AuthState {
  session: UserSession | null
  isAuthenticated: boolean
  isLoading: boolean
  errorMessage: string | null
}

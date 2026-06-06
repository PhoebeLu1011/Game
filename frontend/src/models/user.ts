import type { UserProfile } from './userProfile'

export interface User {
  id: number
  username: string
  email: string
}

export interface RegisterPayload {
  username: string
  email: string
  password: string
}

export interface RegisterFormValues extends RegisterPayload {
  confirmPassword: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface AuthSuccessResponse {
  success: true
  message: string
  user: User
  profile: UserProfile
  access_token: string
}

export interface AuthErrorResponse {
  success: false
  message: string
}

export type AuthResponse = AuthSuccessResponse | AuthErrorResponse

export interface CurrentSessionSuccessResponse {
  success: true
  user: User
  profile: UserProfile
}

export type CurrentSessionResponse = CurrentSessionSuccessResponse | AuthErrorResponse

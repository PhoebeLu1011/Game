import type { User } from './user'

export interface UserProfile {
  id: number
  user_id: number
  exp: number
  level: number
  streak_count: number
  current_difficulty: number
  has_seen_story: boolean
  last_success_date: string | null
  updated_at: string | null
}

export interface CompleteStoryPayload {
  has_seen_story: true
}

export interface UpdateProfilePayload {
  username: string
}

export interface UpdateProfileSuccessResponse {
  success: true
  message: string
  user: User
  profile: UserProfile
}

export interface UserProfileSuccessResponse {
  success: true
  profile: UserProfile
  message?: string
}

export interface UserProfileErrorResponse {
  success: false
  message: string
}

export type UserProfileResponse =
  | UserProfileSuccessResponse
  | UserProfileErrorResponse

export type UpdateProfileResponse =
  | UpdateProfileSuccessResponse
  | UserProfileErrorResponse

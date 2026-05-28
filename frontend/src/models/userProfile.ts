import type { UserLevel } from './level'

export interface UserProfile {
  id: number
  user_id: number
  exp: number
  level: UserLevel
  streak_count: number
  current_difficulty: number
  has_seen_story: boolean
  updated_at: string | null
}

export interface CompleteStoryPayload {
  has_seen_story: true
}

export interface UserProfileSuccessResponse {
  success: true
  profile: UserProfile
}

export interface UserProfileErrorResponse {
  success: false
  message: string
}

export type UserProfileResponse =
  | UserProfileSuccessResponse
  | UserProfileErrorResponse

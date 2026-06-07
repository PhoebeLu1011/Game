import { apiFetch } from './apiClient'
import type {
  UpdateProfilePayload,
  UpdateProfileResponse,
  UserProfileResponse,
} from '../models/userProfile'

export async function getProfile(): Promise<UserProfileResponse> {
  return apiFetch<UserProfileResponse>('/users/profile')
}

export async function completeStory(): Promise<UserProfileResponse> {
  return apiFetch<UserProfileResponse>('/users/profile/story', {
    method: 'PATCH',
  })
}

export async function updateProfile(
  payload: UpdateProfilePayload,
): Promise<UpdateProfileResponse> {
  return apiFetch<UpdateProfileResponse>('/users/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

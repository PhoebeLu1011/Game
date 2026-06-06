import { apiFetch } from './apiClient'
import type { AuthResponse, CurrentSessionResponse, LoginPayload, RegisterPayload } from '../models/user'

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getCurrentSession(): Promise<CurrentSessionResponse> {
  return apiFetch<CurrentSessionResponse>('/auth/me')
}

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://127.0.0.1:5000/api'

export const AUTH_TOKEN_KEY = 'auth_token'

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(localStorage.getItem(AUTH_TOKEN_KEY)
        ? { Authorization: `Bearer ${localStorage.getItem(AUTH_TOKEN_KEY)}` }
        : {}),
      ...(options.headers || {}),
    },
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const message = data?.message || `Request failed: ${res.status}`
    throw new Error(message)
  }

  return data as T
}

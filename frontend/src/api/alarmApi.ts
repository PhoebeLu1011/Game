import { API_BASE_URL, AUTH_TOKEN_KEY, apiFetch } from './apiClient'
import type { Alarm, AlarmListResponse, AlarmResponse } from '../models/alarm'
import type { AlarmEventDueResponse, AlarmEventResponse, AlarmEventStatusResponse } from '../models/alarmEvent'
import type { AlarmSoundListResponse } from '../models/alarmSound';

export interface CreateAlarmInput {
  alarm_time: string
  alarm_sound_id?: number
  label?: string | null
  is_active?: boolean
}

export async function getUserAlarms(): Promise<Alarm[]> {
  const data = await apiFetch<AlarmListResponse>('/alarms')
  if (!data.success) throw new Error(data.message)
  return data.alarms
}

export async function createAlarm(input: CreateAlarmInput): Promise<Alarm> {
  const data = await apiFetch<AlarmResponse>('/alarms', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (!data.success) throw new Error(data.message)
  return data.alarm
}

export async function deleteAlarm(alarmId: number): Promise<Alarm> {
  const data = await apiFetch<AlarmResponse>(`/alarms/${alarmId}`, {
    method: 'DELETE',
  })
  if (!data.success) throw new Error(data.message)
  return data.alarm
}

export async function activateAlarm(alarmId: number): Promise<Alarm> {
  const data = await apiFetch<AlarmResponse>(`/alarms/${alarmId}/activate`, {
    method: 'PATCH',
  })
  if (!data.success) throw new Error(data.message)
  return data.alarm
}

export async function deactivateAlarm(alarmId: number): Promise<Alarm> {
  const data = await apiFetch<AlarmResponse>(`/alarms/${alarmId}/deactivate`, {
    method: 'PATCH',
  })
  if (!data.success) throw new Error(data.message)
  return data.alarm
}

export async function triggerAlarm(alarmId: number) {
  const data = await apiFetch<AlarmEventResponse>('/alarm-events', {
    method: 'POST',
    body: JSON.stringify({ alarm_id: alarmId }),
  })
  if (!data.success) throw new Error(data.message)
  return data.alarm_event
}

export async function triggerDueAlarm() {
  const data = await apiFetch<AlarmEventDueResponse>('/alarm-events/due', { method: 'POST' })
  if (!data.success) throw new Error(data.message)
  return data.alarm_event
}

async function updateAlarmEvent(path: string) {
  const data = await apiFetch<AlarmEventStatusResponse>(path, { method: 'POST' })
  if (!data.success) throw new Error(data.message)
  return data
}

export async function getAlarmEventStatus(alarmEventId: number) {
  const data = await apiFetch<AlarmEventStatusResponse>(`/alarm-events/${alarmEventId}/status`)
  if (!data.success) throw new Error(data.message)
  return data
}

export function startAlarmEvent(alarmEventId: number) {
  return updateAlarmEvent(`/alarm-events/${alarmEventId}/start`)
}

export function timeoutAlarmEvent(alarmEventId: number) {
  return updateAlarmEvent(`/alarm-events/${alarmEventId}/timeout`)
}

export function wakeAlarmEvent(alarmEventId: number) {
  return updateAlarmEvent(`/alarm-events/${alarmEventId}/wake`)
}

export async function getAlarmSounds(): Promise<AlarmSoundListResponse> {
  const data = await apiFetch<AlarmSoundListResponse>('/alarm-sounds');
  return data;
}

export async function getAlarmSoundAudio(alarmSoundId: number): Promise<Blob> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const response = await fetch(`${API_BASE_URL}/alarm-sounds/${alarmSoundId}/audio`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message || `Alarm sound request failed: ${response.status}`)
  }

  return response.blob()
}

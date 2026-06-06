export interface Alarm {
  id: number
  user_id: number
  alarm_sound_id: number
  alarm_time: string
  label: string | null
  is_active: boolean
  created_at: string | null
}

export interface AlarmFormValues {
  alarm_time: string
  alarm_sound_id?: number
  label?: string | null
  is_active?: boolean
}

export type CreateAlarmPayload = AlarmFormValues
export type UpdateAlarmPayload = Partial<AlarmFormValues>

export interface GetUserAlarmsParams {
  user_id: number
}

export interface AlarmListSuccessResponse {
  success: true
  alarms: Alarm[]
}

export interface AlarmSuccessResponse {
  success: true
  message?: string
  alarm: Alarm
}

export interface AlarmErrorResponse {
  success: false
  error_code: string
  message: string
}

export type AlarmListResponse = AlarmListSuccessResponse | AlarmErrorResponse
export type AlarmResponse = AlarmSuccessResponse | AlarmErrorResponse

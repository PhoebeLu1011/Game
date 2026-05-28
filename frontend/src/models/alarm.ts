export type RepeatType = 'once' | 'daily' | 'weekly'

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface Alarm {
  id: number
  user_id: number
  alarm_time: string
  label: string | null
  is_active: boolean
  repeat_type: RepeatType
  repeat_days: Weekday[] | null
  alarm_date: string | null
  repeat_until: string | null
  created_at: string | null
}

export interface OnceAlarmPayload {
  user_id: number
  alarm_time: string
  label?: string | null
  is_active?: boolean
  repeat_type: 'once'
  repeat_days?: null
  alarm_date: string
  repeat_until?: string | null
}

export interface DailyAlarmPayload {
  user_id: number
  alarm_time: string
  label?: string | null
  is_active?: boolean
  repeat_type: 'daily'
  repeat_days?: null
  alarm_date?: null
  repeat_until?: string | null
}

export interface WeeklyAlarmPayload {
  user_id: number
  alarm_time: string
  label?: string | null
  is_active?: boolean
  repeat_type: 'weekly'
  repeat_days: Weekday[]
  alarm_date?: null
  repeat_until?: string | null
}

export type CreateAlarmPayload =
  | OnceAlarmPayload
  | DailyAlarmPayload
  | WeeklyAlarmPayload

export type UpdateAlarmPayload = Omit<CreateAlarmPayload, 'user_id'>

export interface AlarmFormValues {
  alarm_time: string
  label: string
  is_active: boolean
  repeat_type: RepeatType
  repeat_days: Weekday[]
  alarm_date: string
  repeat_until: string
}

export interface GetUserAlarmsParams {
  user_id: number
}

export interface AlarmSuccessResponse {
  success: true
  message?: string
  alarm: Alarm
}

export interface AlarmListSuccessResponse {
  success: true
  alarms: Alarm[]
}

export interface AlarmErrorResponse {
  success: false
  message: string
}

export type AlarmResponse = AlarmSuccessResponse | AlarmErrorResponse

export type AlarmListResponse =
  | AlarmListSuccessResponse
  | AlarmErrorResponse

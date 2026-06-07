export interface AlarmSound {
  id: number
  name: string
  unlock_level: number
  is_unlocked: boolean
}

export interface AlarmSoundListSuccessResponse {
  success: true
  alarm_sounds: AlarmSound[]
}

export interface AlarmSoundErrorResponse {
  success: false
  error_code: string
  message: string
}

export type AlarmSoundListResponse =
  | AlarmSoundListSuccessResponse
  | AlarmSoundErrorResponse

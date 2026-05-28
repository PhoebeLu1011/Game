export interface AlarmSound {
  id: number
  name: string
  file_path: string
  unlock_level: number
}

export interface AlarmSoundListSuccessResponse {
  success: true
  alarm_sounds: AlarmSound[]
}

export interface AlarmSoundErrorResponse {
  success: false
  message: string
}

export type AlarmSoundListResponse =
  | AlarmSoundListSuccessResponse
  | AlarmSoundErrorResponse

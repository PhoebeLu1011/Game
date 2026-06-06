export interface ApiSuccessResponse {
  success: true
  message?: string
}

export interface ApiErrorResponse {
  success: false
  error_code: string
  message: string
}

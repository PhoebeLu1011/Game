class ErrorCode:
    VALIDATION_ERROR = "validation_error"
    NOT_FOUND = "not_found"
    UNAUTHORIZED = "unauthorized"
    FORBIDDEN = "forbidden"
    CONFLICT = "conflict"
    INTERNAL_ERROR = "internal_error"


HTTP_STATUS_BY_ERROR_CODE = {
    ErrorCode.VALIDATION_ERROR: 400,
    ErrorCode.NOT_FOUND: 404,
    ErrorCode.UNAUTHORIZED: 401,
    ErrorCode.FORBIDDEN: 403,
    ErrorCode.CONFLICT: 409,
    ErrorCode.INTERNAL_ERROR: 500,
}


def failure(error_code, message):
    return {
        "success": False,
        "error_code": error_code,
        "message": message,
    }


def status_code_for_result(result, success_code=200):
    if result.get("success"):
        return success_code
    return HTTP_STATUS_BY_ERROR_CODE.get(
        result.get("error_code"),
        400,
    )

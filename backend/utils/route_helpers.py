from flask import current_app, jsonify

from db import get_db_connection
from utils.service_results import ErrorCode, failure


def run_route(action, status_code, *, write=False, log_message="Request failed"):
    conn = None
    try:
        conn = get_db_connection()
        result = action(conn)

        if write and result.get("success"):
            conn.commit()
        else:
            conn.rollback()

        response_status = status_code(result) if callable(status_code) else status_code
        return jsonify(result), response_status
    except Exception as exc:
        current_app.logger.exception(log_message)
        if conn is not None:
            conn.rollback()
        result = failure(ErrorCode.INTERNAL_ERROR, "Server error")
        result["detail"] = str(exc)
        return jsonify(result), 500
    finally:
        if conn is not None:
            conn.close()

import unittest
from unittest.mock import patch

from flask import Flask

from utils.route_helpers import run_route
from utils.service_results import ErrorCode, failure, status_code_for_result


class FakeConnection:
    def __init__(self):
        self.commits = 0
        self.rollbacks = 0
        self.closes = 0

    def commit(self):
        self.commits += 1

    def rollback(self):
        self.rollbacks += 1

    def close(self):
        self.closes += 1


class RouteHelpersTest(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)

    def test_successful_write_commits_and_closes(self):
        conn = FakeConnection()
        with self.app.app_context(), patch(
            "utils.route_helpers.get_db_connection",
            return_value=conn,
        ):
            _, status = run_route(
                lambda _: {"success": True},
                200,
                write=True,
            )

        self.assertEqual(status, 200)
        self.assertEqual(conn.commits, 1)
        self.assertEqual(conn.rollbacks, 0)
        self.assertEqual(conn.closes, 1)

    def test_failed_write_rolls_back(self):
        conn = FakeConnection()
        with self.app.app_context(), patch(
            "utils.route_helpers.get_db_connection",
            return_value=conn,
        ):
            _, status = run_route(
                lambda _: {"success": False},
                lambda _: 400,
                write=True,
            )

        self.assertEqual(status, 400)
        self.assertEqual(conn.commits, 0)
        self.assertEqual(conn.rollbacks, 1)
        self.assertEqual(conn.closes, 1)

    def test_read_rolls_back_to_end_transaction(self):
        conn = FakeConnection()
        with self.app.app_context(), patch(
            "utils.route_helpers.get_db_connection",
            return_value=conn,
        ):
            run_route(lambda _: {"success": True}, 200)

        self.assertEqual(conn.commits, 0)
        self.assertEqual(conn.rollbacks, 1)
        self.assertEqual(conn.closes, 1)

    def test_structured_error_code_maps_to_http_status(self):
        self.assertEqual(
            status_code_for_result(failure(ErrorCode.NOT_FOUND, "renamed message")),
            404,
        )
        self.assertEqual(
            status_code_for_result(failure(ErrorCode.CONFLICT, "renamed message")),
            409,
        )
        self.assertEqual(
            status_code_for_result(failure(ErrorCode.FORBIDDEN, "renamed message")),
            403,
        )
        self.assertEqual(
            status_code_for_result(failure(ErrorCode.INTERNAL_ERROR, "renamed message")),
            500,
        )


if __name__ == "__main__":
    unittest.main()

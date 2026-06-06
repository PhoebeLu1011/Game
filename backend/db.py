import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

DATABASE_TIMEZONE = "Asia/Taipei"


def get_db_connection():
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is required")
    return psycopg2.connect(
        database_url,
        options=f"-c timezone={DATABASE_TIMEZONE}",
    )

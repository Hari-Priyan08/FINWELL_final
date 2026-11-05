import os
import re
import sqlite3
from pathlib import Path

import mysql.connector
from mysql.connector import Error

from config.settings import (
    MYSQL_HOST,
    MYSQL_PORT,
    MYSQL_USER,
    MYSQL_PASSWORD,
    MYSQL_DATABASE,
)

# DB_BACKEND: "auto" (MySQL, fall back to SQLite if unreachable), "mysql", or "sqlite"
DB_BACKEND = os.getenv("DB_BACKEND", "auto").lower()
PROJECT_ROOT = Path(__file__).resolve().parent.parent
SQLITE_PATH = Path(os.getenv("SQLITE_PATH", PROJECT_ROOT / "data" / "finwell.db"))
SCHEMA_FILE = PROJECT_ROOT / "database" / "schema.sql"

_mysql_failed = False
_sqlite_ready = False


# ---------------------------------------------------------------- SQLite fallback (MySQL-compatible wrapper)
def _sqlite_schema():
    sql = SCHEMA_FILE.read_text(encoding="utf-8")
    sql = re.sub(r"CREATE DATABASE[^;]*;|USE [^;]*;", "", sql)
    sql = sql.replace("INT PRIMARY KEY AUTO_INCREMENT", "INTEGER PRIMARY KEY AUTOINCREMENT")
    sql = sql.replace("INSERT IGNORE", "INSERT OR IGNORE").replace(" ON UPDATE CURRENT_TIMESTAMP", "")
    sql = re.sub(r",\s*INDEX \([^)]*\)(,\s*INDEX \([^)]*\))*", "", sql)
    return sql


class _SQLiteCursor:
    def __init__(self, conn, dictionary):
        self._c = conn.cursor()
        self._dict = dictionary
        self.lastrowid = None

    @staticmethod
    def _sql(q):
        q = q.replace("DATABASE(), VERSION()", "'finwell_ai (SQLite)', sqlite_version()")
        q = q.replace("NOW()", "CURRENT_TIMESTAMP").replace("INSERT IGNORE", "INSERT OR IGNORE")
        return q.replace("%s", "?")

    @staticmethod
    def _p(params):
        return tuple(str(v) if hasattr(v, "isoformat") else (float(v) if v.__class__.__name__ == "Decimal" else v) for v in (params or ()))

    def execute(self, query, params=()):
        self._c.execute(self._sql(query), self._p(params))
        self.lastrowid = self._c.lastrowid

    def executemany(self, query, seq):
        self._c.executemany(self._sql(query), [self._p(p) for p in seq])
        self.lastrowid = self._c.lastrowid

    def _row(self, r):
        if r is None or not self._dict or self._c.description is None:
            return r
        return dict(zip([d[0] for d in self._c.description], r))

    def fetchone(self):
        return self._row(self._c.fetchone())

    def fetchall(self):
        return [self._row(r) for r in self._c.fetchall()]

    @property
    def rowcount(self):
        return self._c.rowcount

    def close(self):
        self._c.close()


class _SQLiteConnection:
    def __init__(self):
        global _sqlite_ready
        SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(SQLITE_PATH), timeout=10)
        if not _sqlite_ready:
            self._conn.executescript(_sqlite_schema())
            self._conn.commit()
            _sqlite_ready = True

    def cursor(self, dictionary=False, **_):
        return _SQLiteCursor(self._conn, dictionary)

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()

    def is_connected(self):
        return True

    def close(self):
        self._conn.close()


def get_db_connection():
    """Connect to MySQL; if unavailable (DB_BACKEND=auto), use a local SQLite database with the same schema."""
    global _mysql_failed

    if DB_BACKEND == "sqlite" or (DB_BACKEND == "auto" and _mysql_failed):
        return _SQLiteConnection()

    try:
        connection = mysql.connector.connect(
            host=MYSQL_HOST,
            port=MYSQL_PORT,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD,
            database=MYSQL_DATABASE,
            connection_timeout=5,
        )

        if connection.is_connected():
            return connection

    except Error as error:
        print(f"MySQL connection failed: {error}")

    if DB_BACKEND == "auto":
        _mysql_failed = True
        print(f"Falling back to SQLite at {SQLITE_PATH}")
        return _SQLiteConnection()

    return None


def test_db_connection():
    """Test the connection using a simple query."""

    connection = None

    try:
        connection = get_db_connection()

        if connection is None:
            return {
                "success": False,
                "message": "Could not connect to MySQL."
            }

        cursor = connection.cursor()
        cursor.execute("SELECT DATABASE(), VERSION()")
        database_name, mysql_version = cursor.fetchone()
        cursor.close()

        return {
            "success": True,
            "message": "Successfully connected to the database.",
            "database": database_name,
            "mysql_version": mysql_version,
        }

    except Exception as error:
        return {
            "success": False,
            "message": str(error)
        }

    finally:
        if connection is not None and connection.is_connected():
            connection.close()

"""
SQLite persistence layer for watchlists and portfolio holdings.
DB file: backend/finance.db
"""

import sqlite3
import os
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(__file__), "finance.db")


@contextmanager
def get_db():
    """Yield a SQLite connection with row_factory set to dict."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    """Create tables if they don't exist."""
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS watchlist (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL UNIQUE,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS portfolio (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL,
                qty REAL NOT NULL DEFAULT 1,
                buy_price REAL NOT NULL DEFAULT 0,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


# ── Watchlist CRUD ──────────────────────────────────────────────────────────────

def get_watchlist() -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, symbol, added_at FROM watchlist ORDER BY added_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]


def add_to_watchlist(symbol: str) -> dict:
    with get_db() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO watchlist (symbol) VALUES (?)", (symbol.upper(),)
        )
        row = conn.execute(
            "SELECT id, symbol, added_at FROM watchlist WHERE symbol = ?",
            (symbol.upper(),),
        ).fetchone()
        return dict(row) if row else {"symbol": symbol.upper()}


def remove_from_watchlist(symbol: str) -> bool:
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM watchlist WHERE symbol = ?", (symbol.upper(),)
        )
        return cur.rowcount > 0


# ── Portfolio CRUD ──────────────────────────────────────────────────────────────

def get_portfolio() -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, symbol, qty, buy_price, added_at FROM portfolio ORDER BY added_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]


def add_to_portfolio(symbol: str, qty: float, buy_price: float) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO portfolio (symbol, qty, buy_price) VALUES (?, ?, ?)",
            (symbol.upper(), qty, buy_price),
        )
        return {
            "id": cur.lastrowid,
            "symbol": symbol.upper(),
            "qty": qty,
            "buy_price": buy_price,
        }


def remove_from_portfolio(holding_id: int) -> bool:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM portfolio WHERE id = ?", (holding_id,))
        return cur.rowcount > 0


# ── Chat History ────────────────────────────────────────────────────────────────

def save_chat(role: str, content: str):
    with get_db() as conn:
        conn.execute(
            "INSERT INTO chat_history (role, content) VALUES (?, ?)", (role, content)
        )


def get_chat_history(limit: int = 20) -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT role, content, created_at FROM chat_history ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [dict(r) for r in reversed(rows)]

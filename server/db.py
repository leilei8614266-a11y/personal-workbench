"""本机 SQLite 数据层（WAL 模式），所有数值以 Decimal 字符串存储，缺失为 NULL。"""
from __future__ import annotations

import json
import sqlite3
from typing import Any

from .core import DB_PATH, DATA_DIR, now_str

SCHEMA = """
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS file_batch (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_sha256 TEXT NOT NULL,
  business_date TEXT NOT NULL,
  stored_path TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  error_message TEXT NOT NULL DEFAULT '',
  parsed_at TEXT NOT NULL,
  UNIQUE(source_type, file_sha256, business_date)
);
CREATE INDEX IF NOT EXISTS idx_batch_status ON file_batch(source_type, status, parsed_at);
CREATE TABLE IF NOT EXISTS metric_snapshot (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL,
  metric_name TEXT NOT NULL,
  period_type TEXT NOT NULL,
  period_key TEXT NOT NULL,
  value TEXT,
  target TEXT,
  yoy TEXT,
  mom TEXT,
  unit TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY(batch_id) REFERENCES file_batch(id)
);
CREATE INDEX IF NOT EXISTS idx_snapshot_lookup ON metric_snapshot(period_type, period_key, metric_name);
CREATE TABLE IF NOT EXISTS complaint_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL,
  period_key TEXT NOT NULL,
  date TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '未分类',
  risk TEXT NOT NULL DEFAULT '待确认',
  text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '待处理',
  FOREIGN KEY(batch_id) REFERENCES file_batch(id)
);
CREATE INDEX IF NOT EXISTS idx_complaint_period ON complaint_record(period_key);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time TEXT NOT NULL,
  event TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS personal_item (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_personal_kind ON personal_item(kind);
CREATE TABLE IF NOT EXISTS ai_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time TEXT NOT NULL,
  status TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
"""


def init_db() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with get_conn() as conn:
        conn.executescript(SCHEMA)


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def log_event(event: str, detail: str = "") -> None:
    with get_conn() as conn:
        conn.execute("INSERT INTO audit_log(time, event, detail) VALUES(?,?,?)", (now_str(), event, detail[:500]))
        conn.execute("DELETE FROM audit_log WHERE id NOT IN (SELECT id FROM audit_log ORDER BY id DESC LIMIT 500)")


def get_audit_log(limit: int = 200) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT time, event, detail FROM audit_log ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [dict(r) for r in rows]


def get_config(key: str, default: str = "") -> str:
    with get_conn() as conn:
        row = conn.execute("SELECT value FROM app_config WHERE key=?", (key,)).fetchone()
    return row["value"] if row else default


def set_config(key: str, value: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO app_config(key, value, updated_at) VALUES(?,?,?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at",
            (key, value, now_str()),
        )


def get_settings() -> dict[str, Any]:
    raw = get_config("settings", "{}")
    try:
        cfg = json.loads(raw)
    except json.JSONDecodeError:
        cfg = {}
    return {
        "bizDir": cfg.get("bizDir", ""),
        "compDir": cfg.get("compDir", ""),
        "trigger": cfg.get("trigger", "manual"),
        "pollSeconds": int(cfg.get("pollSeconds", 30)),
        "port": int(cfg.get("port", 8765)),
    }


def save_settings(cfg: dict[str, Any]) -> None:
    set_config("settings", json.dumps(cfg, ensure_ascii=False))


def list_batches(limit: int = 100) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, source_type, file_name, file_sha256, business_date, status, error_message, parsed_at "
            "FROM file_batch ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        out.append({
            "id": d["id"], "date": d["parsed_at"], "name": d["file_name"],
            "type": "经营数据" if d["source_type"] == "business_daily" else "投诉分析",
            "status": d["status"], "err": d["error_message"], "businessDate": d["business_date"],
        })
    return out


def has_ready_batch(source_type: str) -> bool:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT 1 FROM file_batch WHERE source_type=? AND status='已就绪' LIMIT 1", (source_type,)
        ).fetchone()
    return row is not None


def latest_ready_batch(source_type: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM file_batch WHERE source_type=? AND status='已就绪' ORDER BY id DESC LIMIT 1",
            (source_type,),
        ).fetchone()
    return dict(row) if row else None


def get_latest_snapshots(period_type: str, period_key: str) -> list[dict[str, Any]]:
    """按最新已就绪批次的 period_key 取数；同批次同指标仅取最新一条。"""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT s.* FROM metric_snapshot s "
            "JOIN file_batch b ON b.id = s.batch_id "
            "WHERE b.status='已就绪' AND s.period_type=? AND s.period_key=? "
            "ORDER BY s.batch_id DESC, s.id DESC",
            (period_type, period_key),
        ).fetchall()
    seen: set[str] = set()
    out = []
    for r in rows:
        d = dict(r)
        if d["metric_name"] in seen:
            continue
        if d["value"] is None and d["yoy"] is None and d["mom"] is None and d["target"] is None:
            continue
        seen.add(d["metric_name"])
        out.append(d)
    return out


def get_complaint_records(period_key: str, limit: int = 100) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT c.date, c.category, c.risk, c.text, c.status FROM complaint_record c "
            "JOIN file_batch b ON b.id = c.batch_id "
            "WHERE b.status='已就绪' AND c.period_key=? ORDER BY c.id DESC LIMIT ?",
            (period_key, limit),
        ).fetchall()
    return [dict(r) for r in rows]


def get_personal(kind: str) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT id, payload FROM personal_item WHERE kind=? ORDER BY id", (kind,)).fetchall()
    out = []
    for r in rows:
        try:
            item = json.loads(r["payload"])
            if isinstance(item, dict):
                item.setdefault("id", r["id"])
                out.append(item)
        except json.JSONDecodeError:
            continue
    return out


def create_personal(kind: str, payload: dict[str, Any]) -> dict[str, Any]:
    ts = now_str()
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO personal_item(kind, payload, created_at, updated_at) VALUES(?,?,?,?)",
            (kind, json.dumps(payload, ensure_ascii=False), ts, ts),
        )
        pid = cur.lastrowid
    item = dict(payload)
    item["id"] = pid
    return item


def delete_personal(kind: str, item_id: int) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM personal_item WHERE kind=? AND id=?", (kind, item_id))
    return cur.rowcount > 0


def add_feedback(status: str, detail: str = "") -> None:
    with get_conn() as conn:
        conn.execute("INSERT INTO ai_feedback(time, status, detail) VALUES(?,?,?)", (now_str(), status, detail[:500]))


def list_feedback(limit: int = 50) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT time, status, detail FROM ai_feedback ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [dict(r) for r in rows]

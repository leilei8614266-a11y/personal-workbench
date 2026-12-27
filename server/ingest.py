"""文件接入与入库服务（M2）：目录白名单、SHA-256 幂等、事务入库、失败保留旧快照。"""
from __future__ import annotations

import shutil
import sqlite3
from pathlib import Path
from typing import Any

from . import db
from .core import (
    ALLOWED_EXT, ARCHIVE_DIR, ParseError, PathForbiddenError, DirectoryNotAccessibleError,
    desensitize, ensure_within_allowed, extract_business_date, extract_complaints,
    extract_metrics, extract_period, normalize_abs_path, now_str, read_rows, sha256_bytes,
)


def _archive_copy(path: Path, source_type: str, business_date: str) -> str:
    sub = ARCHIVE_DIR / business_date[:7]
    sub.mkdir(parents=True, exist_ok=True)
    dest = sub / f"{source_type}_{business_date}_{path.name}"
    if not dest.exists():
        shutil.copy2(path, dest)
    return str(dest)


def ingest_file(path: Path, source_type: str, allowed_dirs: list[str]) -> dict[str, Any]:
    """解析单份文件并事务入库；重复文件幂等跳过，失败保留上一次有效数据。"""
    name = path.name
    business_date = "UNKNOWN"
    try:
        real = ensure_within_allowed(path, allowed_dirs)
        if real.suffix.lower() not in ALLOWED_EXT:
            raise ParseError("不支持的文件格式：" + real.suffix)
        data = real.read_bytes()
        digest = sha256_bytes(data)
        if source_type == "complaint_monthly":
            payload = None
            try:
                import json
                if real.suffix.lower() == ".json":
                    payload = json.loads(data.decode("utf-8-sig"))
            except Exception:
                payload = None
            rows = read_rows(real, data)
            business_date = extract_period(rows, name, payload) or extract_business_date(rows, name, payload) or "UNKNOWN"
        else:
            payload = None
            try:
                import json
                if real.suffix.lower() == ".json":
                    payload = json.loads(data.decode("utf-8-sig"))
            except Exception:
                payload = None
            rows = read_rows(real, data)
            business_date = extract_business_date(rows, name, payload) or "UNKNOWN"

        with db.get_conn() as conn:
            exists = conn.execute(
                "SELECT status FROM file_batch WHERE source_type=? AND file_sha256=? AND business_date=?",
                (source_type, digest, business_date),
            ).fetchone()
            if exists:
                return {"file": name, "status": "已存在，已跳过", "detail": "幂等键命中（EX-04）"}

            if source_type == "complaint_monthly" and business_date == "UNKNOWN":
                raise ParseError("缺少业务期次（YYYY-MM 或 YYYY-MM-DD），无法形成幂等键")
            if source_type == "business_daily" and business_date == "UNKNOWN":
                raise ParseError("缺少业务日期（YYYY-MM-DD，可来自内容或文件名），无法形成幂等键")

            cur = conn.execute(
                "INSERT INTO file_batch(source_type, file_name, file_sha256, business_date, stored_path, status, error_message, parsed_at) "
                "VALUES(?,?,?,?,?,'解析中','',?)",
                (source_type, name, digest, business_date, "", now_str()),
            )
            batch_id = cur.lastrowid
            ts = now_str()
            if source_type == "business_daily":
                snapshots, missing = extract_metrics(rows)
                if not snapshots:
                    raise ParseError("未匹配到任何标准指标名称，请检查「指标名称」列；缺失：" + "、".join(missing))
                for s in snapshots:
                    pkey = business_date[:7] if s["period_type"] == "monthly" else business_date
                    conn.execute(
                        "INSERT INTO metric_snapshot(batch_id, metric_name, period_type, period_key, value, target, yoy, mom, unit, created_at) "
                        "VALUES(?,?,?,?,?,?,?,?,?,?)",
                        (batch_id, s["metric_name"], s["period_type"], pkey,
                         db_dec(s["value"]), db_dec(s["target"]), db_dec(s["yoy"]), db_dec(s["mom"]), s["unit"], ts),
                    )
                stored = _archive_copy(real, source_type, business_date)
                conn.execute("UPDATE file_batch SET status='已就绪', stored_path=? WHERE id=?", (stored, batch_id))
                detail = f"入库 {len(snapshots)} 条指标快照；未匹配指标不推算：{'、'.join(missing) if missing else '无'}"
            else:
                recs = extract_complaints(rows)
                if not recs:
                    raise ParseError("未找到投诉明细行")
                for r in recs:
                    conn.execute(
                        "INSERT INTO complaint_record(batch_id, period_key, date, category, risk, text, status) "
                        "VALUES(?,?,?,?,?,?,?)",
                        (batch_id, business_date[:7], r["date"], desensitize(r["category"], mask_names=False),
                         desensitize(r["risk"], mask_names=False), r["text"], desensitize(r["status"], mask_names=False)),
                    )
                stored = _archive_copy(real, source_type, business_date)
                conn.execute("UPDATE file_batch SET status='已就绪', stored_path=? WHERE id=?", (stored, batch_id))
                detail = f"入库 {len(recs)} 条脱敏投诉明细"
        db.log_event("data_file_read", f"解析成功 {name} · {business_date} · {detail}")
        return {"file": name, "status": "已就绪", "detail": detail}
    except sqlite3.IntegrityError:
        return {"file": name, "status": "已存在，已跳过", "detail": "幂等键命中（EX-04）"}
    except (ParseError, PathForbiddenError, DirectoryNotAccessibleError, OSError) as e:
        err = str(e)
        # 失败单独留痕，不触碰上一次已就绪快照
        digest_fb = name
        try:
            if path.is_file():
                digest_fb = sha256_bytes(path.read_bytes())
        except Exception:
            pass
        with db.get_conn() as conn:
            try:
                conn.execute(
                    "INSERT OR IGNORE INTO file_batch(source_type, file_name, file_sha256, business_date, status, error_message, parsed_at) "
                    "VALUES(?,?,?,?,'解析失败',?,?)",
                    (source_type, name, digest_fb, business_date, err, now_str()),
                )
            except Exception:
                pass
        db.log_event("data_file_read", f"解析失败 {name} · {err}")
        return {"file": name, "status": "解析失败", "detail": err}


def db_dec(v):
    return None if v is None else str(v)


def scan_directories(source_types: list[str] | None = None, trigger: str = "manual") -> dict[str, Any]:
    """扫描已配置的本机文件夹（只读直接子文件），返回逐份解析结果。"""
    cfg = db.get_settings()
    allowed: list[str] = []
    targets = []
    mapping = {"business_daily": cfg.get("bizDir", ""), "complaint_monthly": cfg.get("compDir", "")}
    for st, raw in mapping.items():
        if source_types and st not in source_types:
            continue
        if not raw:
            continue
        try:
            norm = normalize_abs_path(raw)
            allowed.append(norm)
            targets.append((st, Path(norm)))
        except (PathForbiddenError, DirectoryNotAccessibleError, OSError) as e:
            db.log_event("settings_validate", f"目录校验失败 {raw} · {e}")
            return {"ok": False, "code": "ERR_DIR_NOT_ACCESSIBLE", "message": str(e), "results": []}
    if not targets:
        return {"ok": False, "code": "ERR_DIR_NOT_CONFIGURED", "message": "尚未配置可访问的目录", "results": []}
    results = []
    for st, root in targets:
        for p in sorted(root.iterdir()):
            if p.is_file() and p.suffix.lower() in ALLOWED_EXT:
                results.append(ingest_file(p, st, allowed))
    db.log_event("files_scan", f"触发方式={trigger} · 扫描 {len(targets)} 个目录 · 命中 {len(results)} 份文件")
    return {"ok": True, "trigger": trigger, "scanned": len(results), "results": results}

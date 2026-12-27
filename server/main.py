"""个人工作台本机 FastAPI 服务入口。

仅绑定 127.0.0.1；本机来源校验；出站请求默认阻断；静态资源仅托管 index.html / login.html / styles.css / app.js。
"""
from __future__ import annotations

import json
import os
import socket
import sys
import threading
from contextlib import asynccontextmanager
from decimal import Decimal
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .core import (
    BASE_DIR, COMPARE_METRICS, DEFAULT_PORT, MONTHLY_METRICS, PathForbiddenError,
    DirectoryNotAccessibleError, desensitize, extract_complaints, normalize_abs_path,
    now_str, parse_business_date, read_rows, sha256_bytes, today_iso,
)
from .ingest import ingest_file, scan_directories
from .watcher import watcher

LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}
PORT = int(os.environ.get("WORKBENCH_PORT", str(DEFAULT_PORT)))
_outbound_lock = threading.Lock()


def _is_loopback(host: str) -> bool:
    return str(host).split(":")[0].strip("[]") in LOCAL_HOSTS or str(host).startswith("127.")


def install_outbound_guard() -> None:
    """进程级出站阻断：禁止任何非回环 DNS 解析与 TCP 连接，触发写本机审计日志。"""
    origin_getaddrinfo = socket.getaddrinfo
    origin_create_connection = socket.create_connection

    def guarded_getaddrinfo(host, port, *args, **kwargs):
        if host and not _is_loopback(str(host)):
            with _outbound_lock:
                try:
                    db.log_event("ERR_OUTBOUND_BLOCKED", f"DNS 解析被阻断：{host}")
                except Exception:
                    pass
            raise PermissionError("ERR_OUTBOUND_BLOCKED：本机服务禁止出站请求")
        return origin_getaddrinfo(host, port, *args, **kwargs)

    def guarded_create_connection(address, *args, **kwargs):
        host = address[0] if isinstance(address, tuple) else ""
        if not _is_loopback(host):
            with _outbound_lock:
                try:
                    db.log_event("ERR_OUTBOUND_BLOCKED", f"出站连接被阻断：{host}")
                except Exception:
                    pass
            raise PermissionError("ERR_OUTBOUND_BLOCKED：本机服务禁止出站请求")
        return origin_create_connection(address, *args, **kwargs)

    socket.getaddrinfo = guarded_getaddrinfo
    socket.create_connection = guarded_create_connection


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()
    install_outbound_guard()
    db.log_event("service_start", f"本机服务启动 127.0.0.1:{PORT}")
    watcher.start()
    try:
        yield
    finally:
        watcher.stop()
        db.log_event("service_stop", "本机服务停止")


app = FastAPI(title="个人工作台本机服务", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def local_only_guard(request: Request, call_next):
    host = request.headers.get("host", "")
    hostname = host.split(":")[0].strip("[]")
    origin = request.headers.get("origin", "")
    if hostname not in LOCAL_HOSTS or (origin and not any(f"://{h}:" in origin or f"://{h}" in origin for h in LOCAL_HOSTS)):
        db.log_event("ERR_HOST_FORBIDDEN", f"拒绝非本机来源 host={host} origin={origin}")
        return JSONResponse({"code": "ERR_HOST_FORBIDDEN", "message": "仅接受本机 127.0.0.1 来源"}, status_code=403)
    return await call_next(request)


def _dec_float(v: str | None) -> float | None:
    if v is None:
        return None
    try:
        return float(Decimal(v))
    except Exception:
        return None


def build_metrics_view(date_str: str | None = None) -> dict[str, Any]:
    """基于已就绪批次的指标快照组装前端视图；基准不存在时返回 None，不推算。"""
    latest = db.latest_ready_batch("business_daily")
    if not latest:
        return {"ready": False, "date": date_str or today_iso(), "month": (date_str or today_iso())[:7],
                "yoyBaseDate": None, "momBaseDate": None, "monthly": [], "compare": [], "batchId": None}
    cur_date = date_str or latest["business_date"]
    if not cur_date or len(cur_date) != 10:
        cur_date = latest["business_date"]
    yoy_date = f"{int(cur_date[:4]) - 1}{cur_date[4:]}"
    from datetime import date as _date, timedelta
    mom_date = (_date.fromisoformat(cur_date) - timedelta(days=1)).isoformat()
    month = cur_date[:7]

    m_rows = {r["metric_name"]: r for r in db.get_latest_snapshots("monthly", month)}
    d_rows = {r["metric_name"]: r for r in db.get_latest_snapshots("daily", cur_date)}
    y_rows = {r["metric_name"]: r for r in db.get_latest_snapshots("daily", yoy_date)}
    mo_rows = {r["metric_name"]: r for r in db.get_latest_snapshots("daily", mom_date)}

    monthly = []
    for name, unit, color, _ in MONTHLY_METRICS:
        r = m_rows.get(name) or d_rows.get(name)
        val = _dec_float(r["value"]) if r else None
        target = _dec_float(r["target"]) if r else None
        yoy = _dec_float(r["yoy"]) if r else (_dec_float(y_rows[name]["value"]) if name in y_rows else None)
        rate = round(val / target * 100, 1) if (val is not None and target) else None
        monthly.append({"name": name, "val": val, "unit": (r["unit"] if r else unit),
                        "target": target, "rate": rate, "yoy": yoy, "color": color})

    compare = []
    for name, short, unit, _ in COMPARE_METRICS:
        r = d_rows.get(name) or m_rows.get(name)
        cur = _dec_float(r["value"]) if r else None
        yoy = _dec_float(r["yoy"]) if r else (_dec_float(y_rows[name]["value"]) if name in y_rows else None)
        mom = _dec_float(r["mom"]) if r else (_dec_float(mo_rows[name]["value"]) if name in mo_rows else None)
        compare.append({"name": name, "short": short, "unit": (r["unit"] if r else unit),
                        "cur": cur, "yoy": yoy, "mom": mom})

    return {
        "ready": True, "date": cur_date, "month": month,
        "yoyBaseDate": yoy_date if y_rows else None,
        "momBaseDate": mom_date if mo_rows else None,
        "monthly": monthly, "compare": compare, "batchId": latest["id"],
    }


def build_sentiment_view(period: str | None = None) -> dict[str, Any]:
    latest = db.latest_ready_batch("complaint_monthly")
    if not latest:
        return {"ready": False, "period": "数据缺失", "total": None, "momDelta": "待口径确认",
                "yoyDelta": "待口径确认", "handleRate": "待口径确认", "risk": "待口径确认",
                "categories": [], "records": []}
    pk = period or latest["business_date"][:7]
    with db.get_conn() as conn:
        rows = conn.execute(
            "SELECT c.* FROM complaint_record c JOIN file_batch b ON b.id=c.batch_id "
            "WHERE b.status='已就绪' AND c.period_key=? ORDER BY c.id DESC", (pk,)
        ).fetchall()
    recs = [dict(r) for r in rows]
    counts: dict[str, int] = {}
    for r in recs:
        counts[r["category"]] = counts.get(r["category"], 0) + 1
    palette = ["var(--cat-5)", "var(--cat-3)", "var(--cat-1)", "var(--cat-2)", "var(--cat-4)", "var(--cat-6)", "var(--cat-7)"]
    cats = [{"name": k, "val": v, "color": palette[i % len(palette)]}
            for i, (k, v) in enumerate(sorted(counts.items(), key=lambda x: -x[1])[:7])]
    return {"ready": True, "period": pk + "（本机目录）", "total": len(recs),
            "momDelta": "待口径确认", "yoyDelta": "待口径确认", "handleRate": "待口径确认", "risk": "待口径确认",
            "categories": cats,
            "records": [{"date": r["date"][5:] or "—", "cat": r["category"], "risk": r["risk"],
                         "text": r["text"], "status": r["status"]} for r in recs[:100]]}


def build_summary(date_str: str | None = None) -> dict[str, Any]:
    mv = build_metrics_view(date_str)
    sv = build_sentiment_view()
    if not mv["ready"] and not sv["ready"]:
        return {"degraded": True, "title": "当前无可引用的已入库指标数据",
                "items": ["<strong>当月达成概况：</strong><span class=\"missing-cell\">数据缺失</span>",
                          "<strong>昨日波动点：</strong><span class=\"missing-cell\">数据缺失</span>",
                          "<strong>可考虑的调整方向：</strong><span class=\"missing-cell\">数据缺失</span>"],
                "evidence": "本机目录尚未就绪批次；未定义口径的指标不计算、不补零（C-05）。",
                "batchIds": []}
    items = []
    evidence = []
    if mv["ready"]:
        valid = [m for m in mv["monthly"] if m["val"] is not None]
        if valid:
            m0 = valid[0]
            rate = f"，完成率 {m0['rate']}%" if m0["rate"] is not None else "，目标值缺失"
            items.append(f"<strong>当月达成概况：</strong>{mv['month']}，{mv['date']} 批次共入库 {len(valid)} 项有值月度指标；"
                         f"{m0['name']} {m0['val']}{m0['unit']}{rate}。")
            evidence.append(f"批次 #{mv['batchId']} / 月份 {mv['month']} / 指标 {m0['name']}")
        else:
            items.append("<strong>当月达成概况：</strong><span class=\"missing-cell\">数据缺失</span>")
        cvalid = [c for c in mv["compare"] if c["cur"] is not None and c["yoy"]]
        if cvalid:
            top = max(cvalid, key=lambda c: abs((c["cur"] - c["yoy"]) / c["yoy"]))
            pct = (top["cur"] - top["yoy"]) / top["yoy"] * 100
            items.append(f"<strong>昨日波动点：</strong>{mv['date']}，{top['short']} {top['cur']}{top['unit']}，"
                         f"同比基准 {top['yoy']}{top['unit']}（{'+' if pct >= 0 else ''}{pct:.1f}%），为同比幅度最大项。")
            evidence.append(f"同比基准 {mv['yoyBaseDate'] or '无对比数据'} / 指标 {top['short']}")
        else:
            items.append("<strong>昨日波动点：</strong><span class=\"missing-cell\">无对比数据</span>")
    else:
        items.append("<strong>当月达成概况：</strong><span class=\"missing-cell\">数据缺失</span>")
        items.append("<strong>昨日波动点：</strong><span class=\"missing-cell\">数据缺失</span>")
    if sv["ready"] and sv["categories"]:
        c0 = sv["categories"][0]
        items.append(f"<strong>可考虑的调整方向：</strong>本期投诉量较高分类为「{c0['name']}」（{c0['val']} 条，已脱敏），"
                     "建议复核规则展示一致性；定性结论须人工确认。")
        evidence.append(f"投诉期次 {sv['period']} / 分类 {c0['name']}")
    else:
        items.append("<strong>可考虑的调整方向：</strong>当前缺少可支撑建议的指标依据，请人工核对。")
    return {"degraded": not mv["ready"], "title": "本机目录数据总结与建议草稿",
            "items": items,
            "evidence": "依据（本机目录自动读取）：" + "；".join(evidence) +
                        (f"；数据日期 {mv['date']}" if mv["ready"] else "") +
                        "；口径待确认，定性结论须人工确认（Ask first）。",
            "batchIds": [mv["batchId"]] if mv["ready"] else []}


# ==================== 路由：架构文档第八章 ====================
@app.get("/api/health")
def health():
    return {"ok": True, "service": "个人工作台本机服务", "version": "1.0.0",
            "host": "127.0.0.1", "port": PORT, "watcherLastScan": watcher.last_scan,
            "watcherLastSummary": watcher.last_summary}


@app.get("/api/home/overview")
def home_overview(date: str | None = None):
    mv = build_metrics_view(date)
    sv = build_sentiment_view()
    return {
        "metrics": mv, "sentiment": sv, "summary": build_summary(date),
        "batches": db.list_batches(), "settings": db.get_settings(),
        "todos": db.get_personal("todos"), "schedules": db.get_personal("schedules"),
        "goals": db.get_personal("goals"), "memos": db.get_personal("memos"),
        "weekly_review": db.get_personal("weekly_review"),
        "personal": {k: db.get_personal(k) for k in
                     ("todos", "schedules", "goals", "memos", "plans", "daily_logs", "documents", "weekly_review")},
    }


@app.get("/api/metrics/monthly")
def metrics_monthly(month: str | None = None):
    mv = build_metrics_view()
    rows = [r for r in db.get_latest_snapshots("monthly", month or mv["month"])]
    return {"month": month or mv["month"], "definitionVersion": "待确认",
            "items": [{"metricName": r["metric_name"], "value": _dec_float(r["value"]),
                       "unit": r["unit"], "batchId": r["batch_id"]} for r in rows]}


@app.get("/api/metrics/daily/compare")
def metrics_daily_compare(date: str | None = None, mode: str = "yoy"):
    mv = build_metrics_view(date)
    key = "yoy" if mode == "yoy" else "mom"
    return {"date": mv["date"], "mode": mode,
            "baselineDate": mv.get("yoyBaseDate" if mode == "yoy" else "momBaseDate"),
            "items": [{"metricName": c["name"], "short": c["short"], "unit": c["unit"],
                       "current": c["cur"], "baseline": c[key]} for c in mv["compare"]]}


@app.get("/api/metrics/definitions")
def metrics_definitions():
    return {"version": "待确认（PRD 14.2）",
            "items": [{"metricName": n, "unit": u, "calcType": "待确认", "expression": "",
                       "sourceNote": "口径未冻结前不计算、不推算（C-05）"}
                      for n, u, _, _ in MONTHLY_METRICS + [(a, u, "", []) for a, _, u, _ in COMPARE_METRICS]]}


@app.post("/api/files/scan")
def files_scan(body: dict[str, Any] | None = None):
    body = body or {}
    res = scan_directories(source_types=body.get("sourceTypes"), trigger="manual")
    if not res["ok"]:
        return JSONResponse(res, status_code=400)
    return res


@app.post("/api/files/import")
def files_import(body: dict[str, Any]):
    raw = str(body.get("path") or "").strip()
    st = body.get("sourceType") or "business_daily"
    if st not in ("business_daily", "complaint_monthly"):
        raise HTTPException(400, "sourceType 无效")
    cfg = db.get_settings()
    allowed = []
    for key in ("bizDir", "compDir"):
        if cfg.get(key):
            try:
                allowed.append(normalize_abs_path(cfg[key]))
            except (PathForbiddenError, DirectoryNotAccessibleError, OSError):
                pass
    if not allowed:
        return JSONResponse({"code": "ERR_DIR_NOT_CONFIGURED", "message": "尚未配置可访问目录"}, status_code=400)
    try:
        p = Path(raw).resolve(strict=True)
    except OSError:
        return JSONResponse({"code": "ERR_DIR_NOT_ACCESSIBLE", "message": "文件不存在或不可读取"}, status_code=400)
    return ingest_file(p, st, allowed)


@app.get("/api/files/batches")
def files_batches(limit: int = 100):
    return {"items": db.list_batches(limit)}


@app.get("/api/ai/summary")
def ai_summary(date: str | None = None):
    return build_summary(date)


@app.post("/api/ai/feedback")
def ai_feedback(body: dict[str, Any]):
    status = str(body.get("status") or "")
    if status not in ("adopted", "revised"):
        raise HTTPException(400, "status 须为 adopted 或 revised")
    db.add_feedback(status, str(body.get("detail") or "")[:400])
    db.log_event("ai_feedback", status)
    return {"ok": True, "status": status}


@app.post("/api/ai/tools/{tool_code}/ask")
def ai_tool_ask(tool_code: str, body: dict[str, Any]):
    q = str(body.get("question") or "").strip()
    if not q:
        raise HTTPException(400, "问题不能为空")
    if tool_code == "weight":
        import re
        nums = [float(x) for x in re.findall(r"(\d+(?:\.\d+)?)\s*(?:kg|千克|公斤)", q, re.I)]
        if len(nums) > 1:
            total = sum(Decimal(str(x)) for x in nums)
            ans = {"status": "local_arithmetic", "degraded": False,
                   "text": f"【本地数值加总】{' + '.join(str(x) for x in nums)} = {total} kg。本结果仅做算术合计；"
                           "免费额度、超重费与行李规则来源尚未确认，不判定是否超限或计费，请以官方公布规则为准。"}
        else:
            ans = {"status": "degraded", "degraded": True,
                   "text": "【本地降级提示】未识别到两件及以上行李重量；请按「20kg + 15kg」格式输入。规则来源尚未确认，请以官方公布规则为准。"}
    else:
        ans = {"status": "degraded", "degraded": True,
               "text": f"【本地降级提示】「{tool_code}」知识来源与生效版本尚未确认（T-05），无法核验依据。"
                       "依据 PRD 9.4（Never do），不编造价格或规则；请补充本地规则表后人工核对，并以官方公布规则为准。"}
    db.log_event("ai_tool_invoke", f"{tool_code} · 输入 {len(q)} 字 · {ans['status']}")
    return ans


@app.get("/api/sentiment/overview")
def sentiment_overview():
    return build_sentiment_view()


@app.get("/api/complaints/analysis")
def complaints_analysis(period: str | None = None):
    sv = build_sentiment_view(period)
    return {"period": sv["period"], "total": sv["total"], "momDelta": sv["momDelta"],
            "yoyDelta": sv["yoyDelta"], "handleRate": sv["handleRate"], "risk": sv["risk"],
            "categories": sv["categories"]}


@app.get("/api/complaints")
def complaints(period: str | None = None, limit: int = 100):
    sv = build_sentiment_view(period)
    return {"period": sv["period"], "items": sv["records"][:limit]}


PERSONAL_KINDS = {"todos", "schedules", "goals", "memos", "plans", "daily_logs", "documents", "weekly_review"}


@app.get("/api/personal/{kind}")
def personal_list(kind: str):
    if kind not in PERSONAL_KINDS:
        raise HTTPException(404, "未知数据类型")
    return {"items": db.get_personal(kind)}


@app.post("/api/personal/{kind}")
def personal_create(kind: str, body: dict[str, Any]):
    if kind not in PERSONAL_KINDS:
        raise HTTPException(404, "未知数据类型")
    payload = {k: v for k, v in body.items() if k != "id"}
    item = db.create_personal(kind, payload)
    db.log_event("personal_create", f"{kind} · {str(payload)[:120]}")
    return item


@app.delete("/api/personal/{kind}/{item_id}")
def personal_delete(kind: str, item_id: int):
    if kind not in PERSONAL_KINDS:
        raise HTTPException(404, "未知数据类型")
    ok = db.delete_personal(kind, item_id)
    if not ok:
        raise HTTPException(404, "记录不存在")
    return {"ok": True}


@app.get("/api/settings")
def settings_get():
    cfg = db.get_settings()
    return {**cfg, "watcherLastScan": watcher.last_scan, "watcherLastSummary": watcher.last_summary}


@app.put("/api/settings")
def settings_put(body: dict[str, Any]):
    cur = db.get_settings()
    biz = str(body.get("bizDir", cur["bizDir"]) or "").strip()
    comp = str(body.get("compDir", cur["compDir"]) or "").strip()
    for raw in (biz, comp):
        if raw:
            try:
                normalize_abs_path(raw)
            except (PathForbiddenError, DirectoryNotAccessibleError, OSError) as e:
                db.log_event("settings_validate", f"拒绝无效路径 {raw} · {e}")
                return JSONResponse({"code": "ERR_DIR_NOT_ACCESSIBLE", "message": str(e)}, status_code=400)
    trigger = body.get("trigger", cur["trigger"])
    if trigger not in ("manual", "poll"):
        return JSONResponse({"code": "ERR_INVALID_TRIGGER", "message": "触发方式无效"}, status_code=400)
    poll = max(5, min(3600, int(body.get("pollSeconds", cur["pollSeconds"]))))
    new_cfg = {"bizDir": biz, "compDir": comp, "trigger": trigger, "pollSeconds": poll, "port": PORT}
    db.save_settings(new_cfg)
    db.log_event("settings_save", f"bizDir={biz or '未配置'} · compDir={comp or '未配置'} · trigger={trigger} · poll={poll}s")
    watcher.wake()
    return {"ok": True, **new_cfg}


@app.get("/api/logs/audit")
def audit_logs(limit: int = 200):
    return {"items": db.get_audit_log(limit)}


@app.post("/api/backup")
def backup():
    target = BASE_DIR / "data" / f"workbench_backup_{today_iso()}.db"
    import shutil
    with db.get_conn() as conn:
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    shutil.copy2(db.DB_PATH, target)
    db.log_event("backup", f"本机数据库备份：{target.name}")
    return {"ok": True, "path": str(target), "file": target.name}


@app.post("/api/restore")
def restore(body: dict[str, Any]):
    raw = str(body.get("path") or "")
    if not raw:
        return JSONResponse({"code": "ERR_PATH_FORBIDDEN", "message": "须指定本机备份文件"}, status_code=400)
    p = Path(raw).resolve(strict=True)
    allowed_root = (BASE_DIR / "data").resolve()
    if allowed_root not in p.parents or p.suffix.lower() != ".db":
        return JSONResponse({"code": "ERR_PATH_FORBIDDEN", "message": "仅允许恢复 data 目录下的 .db 备份"}, status_code=400)
    import shutil
    shutil.copy2(p, db.DB_PATH)
    db.log_event("restore", f"已恢复本机备份：{p.name}")
    return {"ok": True, "file": p.name}


# ==================== 静态资源：仅托管白名单前端文件 ====================
@app.get("/")
@app.get("/index.html")
def serve_index():
    return FileResponse(str(BASE_DIR / "index.html"), media_type="text/html; charset=utf-8")


@app.get("/login.html")
def serve_login():
    return FileResponse(str(BASE_DIR / "login.html"), media_type="text/html; charset=utf-8")


@app.get("/styles.css")
def serve_css():
    return FileResponse(str(BASE_DIR / "styles.css"), media_type="text/css; charset=utf-8")


@app.get("/app.js")
def serve_js():
    return FileResponse(str(BASE_DIR / "app.js"), media_type="application/javascript; charset=utf-8")


def main():
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="info", access_log=False)


if __name__ == "__main__":
    main()

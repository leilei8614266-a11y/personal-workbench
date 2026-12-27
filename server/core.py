"""个人工作台本地服务核心：安全边界、路径白名单、脱敏、Decimal 计算与文件解析。

全部逻辑在本机执行，不发起任何出站请求；未定义口径的指标不推算，返回 None。
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import re
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
ARCHIVE_DIR = DATA_DIR / "archives"
DB_PATH = DATA_DIR / "workbench.db"
LOG_DIR = DATA_DIR / "logs"
CFG_PATH = DATA_DIR / "settings.json"
DEFAULT_PORT = 8765

ALLOWED_EXT = {".csv", ".tsv", ".json", ".xlsx"}
MAX_FILE_BYTES = 30 * 1024 * 1024

# 指标展示名 -> 可接受的源文件列名（仅做名称匹配，不定义计算口径）
MONTHLY_METRICS = [
    ("总体行李人均", "元", "var(--cat-1)", ["总体行李人均", "总体行李人均利润", "total_baggage_per_pax"]),
    ("线上行李人均", "元", "var(--cat-2)", ["线上行李人均", "线上行李人均利润", "online_baggage_per_pax"]),
    ("线下行李人均", "元", "var(--cat-4)", ["线下行李人均", "线下行李人均利润", "offline_baggage_per_pax"]),
    ("行李托运率", "%", "var(--cat-6)", ["行李托运率", "托运率", "checked_rate"]),
    ("含优选飞人均", "元", "var(--cat-3)", ["含优选飞人均", "含优选飞行李人均利润", "含优选飞人均利润"]),
]

COMPARE_METRICS = [
    ("总体行李人均", "总体行李人均", "元", ["总体行李人均", "总体行李人均利润", "total_baggage_per_pax"]),
    ("总体购买率", "总体购买率", "%", ["总体购买率", "总体行李购买率", "total_purchase_rate"]),
    ("线上行李购买率", "线上购买率", "%", ["线上行李购买率", "线上购买率", "online_purchase_rate"]),
    ("线下行李购买率", "线下购买率", "%", ["线下行李购买率", "线下购买率", "offline_purchase_rate"]),
    ("升级手提购买率", "升级手提购买率", "%", ["升级手提购买率", "upgrade_carryon_rate"]),
    ("托运率", "行李托运率", "%", ["托运率", "行李托运率", "checked_rate"]),
    ("优选飞占比", "优选飞占比", "%", ["优选飞占比", "premium_share"]),
]

FIELD_ALIASES = {
    "name": ["指标名称", "指标", "metric_name", "name", "metric"],
    "value": ["当期值", "实际值", "数值", "val", "value", "current"],
    "target": ["目标值", "target"],
    "yoy": ["同比基准", "去年同期", "yoy", "yoy_base"],
    "mom": ["环比基准", "上期值", "mom", "mom_base"],
    "unit": ["单位", "unit"],
    "date": ["日期", "业务日期", "统计日期", "date", "business_date"],
    "category": ["分类", "类别", "category", "cat"],
    "text": ["脱敏摘要", "摘要", "内容", "text", "summary"],
    "risk": ["风险", "风险等级", "risk"],
    "status": ["状态", "status"],
    "period": ["期次", "月份", "period"],
}

DATE_RE = re.compile(r"(20\d{2})[-/年.]?(\d{1,2})[-/月.]?(\d{1,2})")
FILENAME_DATE_RE = re.compile(r"(20\d{2})(\d{2})(\d{2})")
MONTH_RE = re.compile(r"^(\d{4})[-/](\d{1,2})$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

PII_PATTERNS = [
    (re.compile(r"\d{17}[\dXx]"), "******************"),
    (re.compile(r"1[3-9]\d{9}"), "1**********"),
    (re.compile(r"\d{10,}"), "**********"),
]
NAME_PATTERN = re.compile(r"[\u4e00-\u9fa5]{1,2}(?=先生|女士|反映|反馈|咨询|投诉|表示|称)")


class PathForbiddenError(Exception):
    """路径越界或不在白名单内。"""


class DirectoryNotAccessibleError(Exception):
    """目录不存在或无访问权限。"""


class ParseError(Exception):
    """文件格式或字段校验失败。"""


def now_str() -> str:
    import datetime
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def today_iso() -> str:
    import datetime
    return datetime.date.today().isoformat()


def normalize_abs_path(raw: str) -> str:
    """校验绝对路径、禁止越界片段，返回 realpath 规范化结果。"""
    if not raw or not isinstance(raw, str):
        raise PathForbiddenError("目录路径不能为空")
    if ".." in raw.replace("\\", "/").split("/"):
        raise PathForbiddenError("路径含越界片段「..」，禁止读取（EX-01）")
    if not (re.match(r"^[A-Za-z]:[\\/]", raw) or raw.startswith("\\\\") or raw.startswith("/")):
        raise PathForbiddenError("目录须为本机绝对路径（EX-01）")
    p = Path(raw).expanduser().resolve(strict=True)
    if not p.is_dir():
        raise DirectoryNotAccessibleError("目录不存在或不是文件夹：" + str(p))
    if os.access(p, os.R_OK) is False:
        raise DirectoryNotAccessibleError("目录无读取权限：" + str(p))
    return str(p)


def validate_directory(raw: str) -> str:
    """设置保存与读取前双重校验，返回规范化目录。"""
    try:
        return normalize_abs_path(raw)
    except FileNotFoundError as e:
        raise DirectoryNotAccessibleError("目录不存在：" + str(raw)) from e
    except PermissionError as e:
        raise DirectoryNotAccessibleError("目录无访问权限：" + str(raw)) from e
    except OSError as e:
        raise DirectoryNotAccessibleError("目录不可访问：" + str(e)) from e


def ensure_within_allowed(path: Path, allowed_dirs: list[str]) -> Path:
    """读取前再次校验目标文件位于已配置目录白名单内。"""
    real = path.resolve(strict=True)
    for d in allowed_dirs:
        try:
            root = Path(d).resolve(strict=True)
            if real == root or root in real.parents:
                return real
        except OSError:
            continue
    raise PathForbiddenError("文件不在已配置的目录白名单内：" + str(path))


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def desensitize(text: Any, mask_names: bool = True) -> str:
    """投诉明细入库前脱敏：身份证号、手机号、长数字订单号；自由文本另脱敏中文姓名。"""
    s = str(text or "")
    for pattern, repl in PII_PATTERNS:
        s = pattern.sub(repl, s)
    if mask_names:
        s = NAME_PATTERN.sub(lambda m: m.group(0)[0] + "*" * (len(m.group(0)) - 1), s)
    return s


def to_decimal(v: Any) -> Decimal | None:
    if v is None or str(v).strip() == "":
        return None
    try:
        d = Decimal(str(v).strip().replace(",", "").replace("%", "").strip())
        if not d.is_finite():
            return None
        return d
    except (InvalidOperation, ValueError):
        return None


def dec_str(d: Decimal | None, places: int = 1) -> str | None:
    if d is None:
        return None
    q = Decimal("1").scaleb(-places)
    return str(d.quantize(q, rounding=ROUND_HALF_UP))


def pick_field(row: dict[str, Any], key: str) -> Any:
    for alias in FIELD_ALIASES.get(key, [key]):
        if alias in row and row[alias] not in (None, ""):
            return row[alias]
    return None


def normalize_key(s: str) -> str:
    return re.sub(r"[\s_\-()（）]", "", str(s or "")).strip().lower()


def match_metric(name: str, candidates: list[str]) -> bool:
    nk = normalize_key(name)
    return any(nk == normalize_key(c) for c in candidates)


def parse_business_date(text: str, filename: str) -> str | None:
    m = ISO_DATE_RE.search(text)
    if m:
        return m.group(0)
    m = DATE_RE.search(text)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"
    m = FILENAME_DATE_RE.search(filename)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"
    return None


def read_rows(path: Path, data: bytes) -> list[dict[str, Any]]:
    """解析 CSV/TSV/JSON/XLSX 为行字典列表。"""
    ext = path.suffix.lower()
    if ext not in ALLOWED_EXT:
        raise ParseError("不支持的文件格式：" + ext)
    if len(data) > MAX_FILE_BYTES:
        raise ParseError("文件大小超过 30MB 上限")
    if ext == ".json":
        try:
            obj = json.loads(data.decode("utf-8-sig"))
        except (UnicodeDecodeError, json.JSONDecodeError) as e:
            raise ParseError("JSON 格式无效：" + str(e)) from e
        if isinstance(obj, list):
            return [r for r in obj if isinstance(r, dict)]
        if isinstance(obj, dict):
            for k in ("rows", "records", "data", "compare", "categories"):
                if isinstance(obj.get(k), list):
                    return [r for r in obj[k] if isinstance(r, dict)]
            return [obj]
        raise ParseError("JSON 顶层须为对象或数组")
    if ext in (".csv", ".tsv"):
        try:
            txt = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            try:
                txt = data.decode("gb18030")
            except UnicodeDecodeError as e:
                raise ParseError("CSV 编码无法识别，请使用 UTF-8 或 GB18030") from e
        sep = "\t" if ext == ".tsv" else ("," if "," in txt.splitlines()[0] else "\t")
        reader = csv.DictReader(io.StringIO(txt), delimiter=sep)
        return [{str(k).strip(): (v.strip() if isinstance(v, str) else v) for k, v in r.items() if k} for r in reader]
    # xlsx
    try:
        from openpyxl import load_workbook
    except ImportError as e:
        raise ParseError("未安装 openpyxl，无法解析 xlsx") from e
    try:
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        ws = wb.active
        it = ws.iter_rows(values_only=True)
        header = next(it, None)
        if not header:
            raise ParseError("Excel 文件为空或缺少表头")
        cols = [str(c).strip() if c is not None else "" for c in header]
        return [{cols[i]: row[i] for i in range(min(len(cols), len(row)))} for row in it if any(x is not None for x in row)]
    except ParseError:
        raise
    except Exception as e:
        raise ParseError("Excel 解析失败：" + str(e)) from e


def extract_business_date(rows: list[dict[str, Any]], filename: str, payload: Any = None) -> str | None:
    if isinstance(payload, dict):
        for k in ("businessDate", "business_date", "业务日期", "日期", "date", "period", "期次"):
            if payload.get(k):
                d = parse_business_date(str(payload[k]), filename)
                if d:
                    return d
    for r in rows[:20]:
        v = pick_field(r, "date") or pick_field(r, "period")
        if v:
            d = parse_business_date(str(v), filename)
            if d:
                return d
    return parse_business_date("", filename)


def extract_period(rows: list[dict[str, Any]], filename: str, payload: Any = None) -> str | None:
    if isinstance(payload, dict) and payload.get("period"):
        return str(payload["period"]).strip()
    for r in rows[:20]:
        v = pick_field(r, "period")
        if v:
            return str(v).strip()
    d = extract_business_date(rows, filename, payload)
    return d[:7] if d else None


def extract_metrics(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[str]]:
    """按标准指标展示名匹配，返回 (快照列表, 未匹配指标名列表)。不推算任何缺失值。"""
    snapshots: list[dict[str, Any]] = []
    matched: set[str] = set()
    for r in rows:
        raw_name = str(pick_field(r, "name") or "").strip()
        if not raw_name:
            continue
        for disp, unit, color, aliases in MONTHLY_METRICS:
            if match_metric(raw_name, aliases):
                matched.add(disp)
                snapshots.append({
                    "metric_name": disp, "period_type": "monthly", "unit": str(pick_field(r, "unit") or unit),
                    "value": to_decimal(pick_field(r, "value")),
                    "target": to_decimal(pick_field(r, "target")),
                    "yoy": to_decimal(pick_field(r, "yoy")),
                    "mom": to_decimal(pick_field(r, "mom")),
                    "color": color,
                })
                break
        for disp, short, unit, aliases in COMPARE_METRICS:
            if match_metric(raw_name, aliases):
                matched.add(disp)
                snapshots.append({
                    "metric_name": disp, "period_type": "daily", "unit": str(pick_field(r, "unit") or unit),
                    "value": to_decimal(pick_field(r, "value")),
                    "target": to_decimal(pick_field(r, "target")),
                    "yoy": to_decimal(pick_field(r, "yoy")),
                    "mom": to_decimal(pick_field(r, "mom")),
                    "color": "",
                })
                break
    all_names = {x[0] for x in MONTHLY_METRICS} | {x[0] for x in COMPARE_METRICS}
    missing = sorted(all_names - matched)
    return snapshots, missing


def extract_complaints(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out = []
    for r in rows:
        raw = pick_field(r, "text")
        out.append({
            "date": desensitize(pick_field(r, "date") or "", mask_names=False)[:10],
            "category": desensitize(pick_field(r, "category") or "未分类", mask_names=False),
            "risk": desensitize(pick_field(r, "risk") or "待确认", mask_names=False),
            "text": desensitize(raw),
            "status": desensitize(pick_field(r, "status") or "待处理", mask_names=False),
        })
    return out

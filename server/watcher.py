"""本机目录自动轮询守护线程：仅在设置 trigger='poll' 时扫描已配置目录。"""
from __future__ import annotations

import threading

from . import db
from .ingest import scan_directories


class DirectoryWatcher:
    def __init__(self) -> None:
        self._stop = threading.Event()
        self._wake = threading.Event()
        self._thread: threading.Thread | None = None
        self.last_scan: str = ""
        self.last_summary: str = ""

    def start(self) -> None:
        if self._thread and self._thread.is_alive():
            return
        self._stop.clear()
        self._thread = threading.Thread(target=self._loop, name="workbench-dir-watcher", daemon=True)
        self._thread.start()

    def wake(self) -> None:
        """配置保存或手动扫描后唤醒轮询线程，立即按新配置执行。"""
        self._wake.set()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()

    def _loop(self) -> None:
        while not self._stop.is_set():
            cfg = db.get_settings()
            interval = max(5, min(3600, int(cfg.get("pollSeconds", 30))))
            if cfg.get("trigger") == "poll" and (cfg.get("bizDir") or cfg.get("compDir")):
                from .core import now_str
                try:
                    res = scan_directories(trigger="poll")
                    self.last_scan = now_str()
                    self.last_summary = (
                        f"扫描 {res.get('scanned', 0)} 份 · "
                        + "；".join(f"{r['file']}：{r['status']}" for r in res.get("results", []))[:300]
                    )
                except Exception as e:  # 守护线程不可因单次异常退出
                    db.log_event("files_scan_error", str(e))
            self._wake.wait(interval)
            self._wake.clear()


watcher = DirectoryWatcher()

#!/usr/bin/env python3
"""Mirror public TVBox JSON configs without executing remote code."""
from __future__ import annotations

import json
import os
import pathlib
import sys
import time
import urllib.request
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
SOURCES = {
    "tvbox.json": "https://raw.githubusercontent.com/Lightconer/tvbox-ysc-config/main/output/%E5%8D%95%E4%BB%93%E8%81%9A%E5%90%88.json",
    "4k.json": "https://raw.githubusercontent.com/Lightconer/tvbox-ysc-config/main/output/4k.json",
}
UA = "Youhuyan-Config-Mirror/1.0 (+https://github.com/huqingci1234/resource-hub)"


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=35) as response:
        raw = response.read(15 * 1024 * 1024 + 1)
    if len(raw) > 15 * 1024 * 1024:
        raise ValueError("JSON response exceeds 15 MiB")
    data = json.loads(raw.decode("utf-8-sig"))
    if not isinstance(data, dict):
        raise ValueError("top-level JSON must be an object")
    if not isinstance(data.get("sites"), list) and not isinstance(data.get("urls"), list):
        raise ValueError("JSON has neither sites nor urls array")
    return data


def write_json(path: pathlib.Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    old_status_path = OUT / "status.json"
    try:
        old_status = json.loads(old_status_path.read_text(encoding="utf-8")) if old_status_path.exists() else {}
    except Exception:
        old_status = {}

    status = {
        "project": "尤湖沿在线影视接口",
        "checked_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "upstream": "Lightconer/tvbox-ysc-config",
        "files": {},
        "notes": [
            "仅镜像并解析 JSON，不执行远程 JS/PY/JAR/spider。",
            "上游聚合配置中的 127.0.0.1 弹幕地址不可作为公网服务使用，因此不声明弹幕已接通。",
            "4K 标签来自上游配置，实际清晰度取决于源站与播放线路。"
        ],
    }
    failed = 0
    for filename, url in SOURCES.items():
        try:
            data = fetch_json(url)
            # Do not expose a loopback-only danmaku endpoint as if it were public.
            if isinstance(data.get("danmaku"), str) and (
                "127.0.0.1" in data["danmaku"] or "localhost" in data["danmaku"]
            ):
                data.pop("danmaku", None)
            # The upstream spider field is not executed or mirrored by this project.
            data.pop("spider", None)
            data["warningText"] = (
                "尤湖沿在线配置镜像：来源为公开第三方配置；源站与清晰度不作保证。"
                "本镜像不执行远程脚本，部分扩展站点可能需要客户端内置采集器。"
            )
            write_json(OUT / filename, data)
            status["files"][filename] = {
                "ok": True,
                "site_count": len(data.get("sites", [])),
                "updated_at_utc": status["checked_at_utc"],
                "source": url,
            }
            print(f"UPDATED {filename}: {len(data.get('sites', []))} sites")
        except Exception as exc:
            failed += 1
            status["files"][filename] = {
                "ok": False,
                "error": str(exc)[:500],
                "kept_previous_file": (OUT / filename).exists(),
                "source": url,
            }
            print(f"FAILED {filename}: {exc}", file=sys.stderr)

    write_json(old_status_path, status)
    # Partial success is acceptable; if every upstream failed, fail the workflow
    # while retaining the last known good output files.
    return 1 if failed == len(SOURCES) else 0


if __name__ == "__main__":
    raise SystemExit(main())

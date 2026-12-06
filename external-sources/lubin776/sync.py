#!/usr/bin/env python3
"""Mirror public index/list files from lubin776/tvbox-api-backup; never execute remote code."""
from __future__ import annotations
import json
import pathlib
import urllib.request
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent
BASE = "https://raw.githubusercontent.com/lubin776/tvbox-api-backup/main/"
FILES = {
    "api_list.json": "api_list.json",
    "apilinks.txt": "apilinks.txt",
    "cjlist.txt": "cjlist.txt",
    "livelist.txt": "livelist.txt",
    "pylist.txt": "pylist.txt",
}
UA = "Youhuyan-External-Resource-Mirror/1.0"

def fetch(name: str, path: str) -> str:
    req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as response:
        raw = response.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError(f"{name}: source file exceeds 8 MiB")
    return raw.decode("utf-8-sig")

def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    status = {
        "source_repository": "https://github.com/lubin776/tvbox-api-backup",
        "source_project_page": "https://lubin776.github.io/tvbox-api-backup/",
        "backup_pages": ["https://0.12yue.de5.net/", "https://0.cdz.qzz.io/"],
        "synced_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "files": {},
        "notice": "仅镜像公开索引文本；不执行、不下载远程 JS/PY/JAR/spider，不验证资源版权或播放可用性。"
    }
    successes = 0
    for name, upstream_path in FILES.items():
        try:
            content = fetch(name, upstream_path)
            if name == "api_list.json":
                parsed = json.loads(content)
                if not isinstance(parsed, dict) or not isinstance(parsed.get("API_LIST"), list):
                    raise ValueError("unexpected API_LIST JSON structure")
            (ROOT / name).write_text(content.rstrip() + "\n", encoding="utf-8")
            status["files"][name] = {"ok": True, "source": BASE + upstream_path, "bytes": len(content.encode("utf-8"))}
            successes += 1
            print(f"UPDATED {name}")
        except Exception as exc:
            status["files"][name] = {"ok": False, "error": str(exc)[:400], "source": BASE + upstream_path}
            print(f"FAILED {name}: {exc}")
    (ROOT / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if successes == 0:
        raise SystemExit("All upstream index downloads failed; no usable source data was refreshed.")

if __name__ == "__main__":
    main()

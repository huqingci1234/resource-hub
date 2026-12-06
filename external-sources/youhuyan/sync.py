#!/usr/bin/env python3
"""Mirror public TVBox index text and build Youhuyan JSON catalogs; never execute remote code."""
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
UA = "Youhuyan-External-Resource-Mirror/1.1"

def fetch(name: str, path: str) -> str:
    req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as response:
        raw = response.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError(f"{name}: source file exceeds 8 MiB")
    return raw.decode("utf-8-sig")

def unique(values):
    seen, result = set(), []
    for value in values:
        value = value.strip()
        if value and value not in seen:
            seen.add(value)
            result.append(value)
    return result

def parse_pipe_list(path: pathlib.Path, kind: str):
    items, seen = [], set()
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if kind == "live":
            parts = [part.strip() for part in line.split("|")]
            if len(parts) < 4:
                continue
            name, date, size, url = parts[:4]
            if not url.startswith(("http://", "https://")) or url in seen:
                continue
            seen.add(url)
            items.append({"name": name, "updated": date, "size": size, "url": url,
                          "source": parts[4] if len(parts) > 4 else "",
                          "user_agent": parts[5] if len(parts) > 5 else ""})
            continue
        import re
        match = re.match(r"^([^|]+)\\|(.*)\\|type:\\s*([^|]+)\\|api:\\s*(https?://.+)$", line, re.I)
        if not match:
            continue
        item_id, display, type_value, api = match.groups()
        api = api.strip()
        if api in seen:
            continue
        seen.add(api)
        value = int(type_value.strip()) if kind == "collect" and type_value.strip().isdigit() else (type_value.strip() if kind == "collect" else 3)
        items.append({"id": item_id.strip(), "name": display.strip() or item_id.strip(), "type": value, "api": api})
    return items

def build_catalogs():
    raw_api = json.loads((ROOT / "api_list.json").read_text(encoding="utf-8-sig"))
    api_rows = raw_api.get("API_LIST")
    if not isinstance(api_rows, list):
        raise ValueError("api_list.json missing API_LIST array")
    vod_rows, row_keys = [], set()
    for row in api_rows:
        if not isinstance(row, list) or len(row) < 2:
            continue
        name = str(row[0]).strip()
        urls = unique([str(x) for x in row[1:] if isinstance(x, str)])
        urls = [u for u in urls if u.startswith(("http://", "https://"))]
        if not name or not urls:
            continue
        key = (name, tuple(urls))
        if key not in row_keys:
            row_keys.add(key)
            vod_rows.append([name] + urls)
    # Merge additional named VOD endpoints from apilinks.txt.
    for line in (ROOT / "apilinks.txt").read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [part.strip() for part in line.split(",")]
        name, urls = parts[0], unique(parts[1:])
        urls = [url for url in urls if url.startswith(("http://", "https://"))]
        if not name or not urls:
            continue
        existing = next((row for row in vod_rows if row[0] == name), None)
        if existing is None:
            vod_rows.append([name] + urls)
            row_keys.add((name, tuple(urls)))
        else:
            existing_urls = unique(existing[1:] + urls)
            existing[:] = [name] + existing_urls

    mirrors = {}
    for name, urls in (raw_api.get("API_MIRRORS") or {}).items():
        clean = unique([u for u in urls if isinstance(u, str)])
        if clean:
            mirrors[str(name)] = clean

    collect = parse_pipe_list(ROOT / "cjlist.txt", "collect")
    live = parse_pipe_list(ROOT / "livelist.txt", "live")
    py_sites = parse_pipe_list(ROOT / "pylist.txt", "py")
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    source = {
        "repository": "https://github.com/lubin776/tvbox-api-backup",
        "note": "索引来源于上游公开清单；收录不代表接口已逐条连通、可播放或获得授权。"
    }
    all_catalog = {
        "name": "尤湖沿影视资源总索引",
        "version": 1,
        "generated_at_utc": now,
        "source": source,
        "categories": {
            "vod_apis": [{"name": row[0], "urls": row[1:]} for row in vod_rows],
            "collect_sites": collect,
            "live_sources": live,
            "py_sites": py_sites
        },
        "counts": {
            "vod_apis": len(vod_rows),
            "collect_sites": len(collect),
            "live_sources": len(live),
            "py_sites": len(py_sites)
        }
    }
    vod_catalog = {
        "name": "尤湖沿点播接口",
        "version": 1,
        "generated_at_utc": now,
        "source": source,
        "API_LIST": vod_rows,
        "API_MIRRORS": mirrors
    }
    (ROOT / "youhuyan-all-resources.json").write_text(json.dumps(all_catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "youhuyan-vod-apis.json").write_text(json.dumps(vod_catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("CATALOG_COUNTS " + json.dumps(all_catalog["counts"], ensure_ascii=False))

def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    status = {
        "source_repository": "https://github.com/lubin776/tvbox-api-backup",
        "source_project_page": "https://lubin776.github.io/tvbox-api-backup/",
        "backup_pages": ["https://0.12yue.de5.net/", "https://0.cdz.qzz.io/"],
        "synced_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "files": {},
        "notice": "仅镜像公开索引文本并生成目录 JSON；不执行、不下载远程 JS/PY/JAR/spider，不验证资源版权或播放可用性。"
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
    if successes == 0 and not (ROOT / "api_list.json").exists():
        raise SystemExit("All upstream downloads failed and no previous index cache exists.")
    build_catalogs()

if __name__ == "__main__":
    main()

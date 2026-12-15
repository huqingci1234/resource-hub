#!/usr/bin/env python3
"""Collect public posts from @aya_app_tool into a private-to-the-site review queue.

Nothing collected here is published automatically. Every record starts with
status="pending" and includes source metadata for an administrator to inspect.
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
QUEUE_FILE = ROOT / "telegram-pending.json"
CHANNEL = "aya_app_tool"
CHANNEL_URL = f"https://t.me/s/{CHANNEL}"
MAX_POSTS = 40
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def fetch_page() -> str:
    request = Request(CHANNEL_URL, headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"})
    with urlopen(request, timeout=30) as response:
        if response.status != 200:
            raise RuntimeError(f"Telegram returned HTTP {response.status}")
        raw = response.read()
    return raw.decode("utf-8", errors="replace")


def clean_text(value: str) -> str:
    value = value.replace("\xa0", " ")
    value = re.sub(r"[ \t]+", " ", value)
    value = re.sub(r"\n{3,}", "\n\n", value)
    return value.strip()


def infer_category(text: str, filenames: list[str]) -> str:
    sample = (text + " " + " ".join(filenames)).lower()
    has_android = any(x in sample for x in ("android", "安卓", "apk", "arm64", "v8a", "tv版"))
    has_windows = any(x in sample for x in ("windows", ".exe", ".msi"))
    if has_android and has_windows:
        return "多平台"
    if has_android:
        return "安卓 / 安卓 TV"
    if has_windows:
        return "Windows / 工具"
    if "github.com" in sample or "开源" in sample:
        return "GitHub / 开源项目"
    return "待分类"

def load_queue() -> list[dict]:
    if not QUEUE_FILE.exists():
        return []
    parsed = json.loads(QUEUE_FILE.read_text(encoding="utf-8"))
    if not isinstance(parsed, list):
        raise ValueError("telegram-pending.json must contain a JSON array")
    return parsed


def extract_records(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    wraps = soup.select("div.tgme_widget_message_wrap")
    if not wraps:
        title = soup.title.get_text(strip=True) if soup.title else "none"
        raise RuntimeError(f"No Telegram message containers found (HTML bytes={len(html)}, title={title}); refusing to report a false successful collection")
    post_attr_count = sum(1 for node in wraps if node.get("data-post"))
    text_node_count = sum(1 for node in wraps if node.select_one(".tgme_widget_message_text"))
    print(f"Telegram HTML diagnostics: wraps={len(wraps)}, data-post={post_attr_count}, message-text={text_node_count}, bytes={len(html)}")
    records: list[dict] = []

    for wrap in wraps[-MAX_POSTS:]:
        post_node = wrap if wrap.get("data-post") else wrap.select_one("[data-post]")
        post_key = (post_node.get("data-post") or "").strip() if post_node else ""
        if not post_key:
            continue
        post_id = post_key.rsplit("/", 1)[-1]
        if not post_id.isdigit():
            continue

        text_node = wrap.select_one(".tgme_widget_message_text")
        message_text = clean_text(text_node.get_text("\n", strip=True)) if text_node else ""
        full_lines = [clean_text(line) for line in wrap.get_text("\n", strip=True).splitlines()]
        full_lines = [line for line in full_lines if line]

        file_names: list[str] = []
        file_ext = re.compile(r"\.(?:apk|exe|msi|zip|7z|rar|ipa|dmg|json|txt|py|js|jar|pdf)$", re.I)
        for line in full_lines:
            candidate = line.strip(" \t•·")
            if candidate.startswith(("https://", "http://")):
                continue
            if file_ext.search(candidate) and candidate not in file_names:
                file_names.append(candidate[:180])
        for selector in (
            ".tgme_widget_message_document_name",
            ".tgme_widget_message_video",
            ".tgme_widget_message_photo",
        ):
            for node in wrap.select(selector):
                label = clean_text(node.get("title") or node.get_text(" ", strip=True))
                if label and label not in file_names:
                    file_names.append(label[:180])

        date_node = wrap.select_one(".tgme_widget_message_date time")
        published_at = date_node.get("datetime") if date_node else None

        resource_links: list[str] = []
        if text_node:
            for anchor in text_node.select("a[href]"):
                href = (anchor.get("href") or "").strip()
                if href.startswith(("https://", "http://")) and "t.me/" not in href:
                    if href not in resource_links:
                        resource_links.append(href)

        if not message_text and not file_names:
            continue

        title = ""
        for line in message_text.splitlines():
            candidate = re.sub(r"^[^\w\u4e00-\u9fff]+", "", line.strip()).strip(" ：:，,。")
            if candidate and not re.search(r"\b\d+(?:\.\d+)?\s*(?:KB|MB|GB)\b|\bviews?\b", candidate, re.I):
                title = candidate
                break
        if not title and file_names:
            title = file_names[0]
        if title and file_ext.search(title):
            title = re.sub(r"[-_ ](?:v?\d.*)$", "", title, flags=re.I).strip(" -_")
        title = title[:120] or f"Telegram 资源 {post_id}"

        records.append({
            "id": f"telegram-{post_id}",
            "title": title,
            "category": infer_category(message_text, file_names),
            "description": (message_text or "\n".join(file_names))[:5000],
            "resource_links": resource_links,
            "attachments": file_names,
            "published_at": published_at,
            "source_channel": f"@{CHANNEL}",
            "source_post_id": post_id,
            "source_url": f"https://t.me/{CHANNEL}/{post_id}",
            "collected_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "status": "pending",
            "review_note": "",
        })

    if not records:
        raise RuntimeError("Telegram page loaded but no post records could be extracted; refusing to report a successful empty collection")
    return records

def main() -> int:
    html = fetch_page()
    incoming = extract_records(html)
    queue = load_queue()
    by_post = {str(item.get("source_post_id")): item for item in queue}
    added: list[dict] = []
    refreshed = 0
    for item in incoming:
        post_id = str(item["source_post_id"])
        existing = by_post.get(post_id)
        if existing is None:
            queue.append(item)
            by_post[post_id] = item
            added.append(item)
        elif existing.get("status", "pending") == "pending":
            # Refresh extraction fields while preserving moderation state and notes.
            for key in ("title", "category", "description", "resource_links", "attachments", "published_at"):
                if item.get(key) and existing.get(key) != item.get(key):
                    existing[key] = item[key]
                    refreshed += 1

    if added or refreshed:
        queue.sort(
            key=lambda item: item.get("published_at") or item.get("collected_at") or "",
            reverse=True,
        )
        QUEUE_FILE.write_text(
            json.dumps(queue, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    print(f"Channel: @{CHANNEL}")
    print(f"Recent posts parsed: {len(incoming)}")
    print(f"Queue file: {QUEUE_FILE}")
    print(f"New review items added: {len(added)}")
    print(f"Pending fields refreshed: {refreshed}")
    print(f"Total queue records: {len(queue)}")
    print("Publication: disabled; all newly collected records remain pending.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"Collector failed: {exc}", file=sys.stderr)
        raise

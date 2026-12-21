#!/usr/bin/env python3
"""Mirror authorized Telegram channel attachments into GitHub Releases."""
from __future__ import annotations
import hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
from telethon import TelegramClient
from telethon.sessions import StringSession

OWNER = os.getenv("GITHUB_REPOSITORY_OWNER", "huqingci1234")
REPO = os.getenv("GITHUB_REPOSITORY", "huqingci1234/resource-hub")
CHANNELS = [x.strip().lstrip("@") for x in os.getenv("TELEGRAM_MIRROR_CHANNELS", "").split(",") if x.strip()]
API_ID = os.environ["TELEGRAM_API_ID"]
API_HASH = os.environ["TELEGRAM_API_HASH"]
SESSION = os.environ["TELEGRAM_SESSION"]
GH_TOKEN = os.environ["GH_TOKEN"]
ADMIN_TOKEN = os.getenv("GITHUB_ADMIN_TOKEN", "")
COLLECTOR_URL = os.getenv("NEON_COLLECTOR_URL", "").rstrip("/")
MAX_BYTES = 2 * 1024 * 1024 * 1024
ALLOWED = {".apk", ".jar", ".zip", ".7z", ".rar", ".exe", ".msi", ".dmg", ".ipa", ".pdf", ".json", ".txt", ".py", ".js"}

def safe_name(value: str) -> str:
    value = re.sub(r"[^0-9A-Za-z._()\-\u4e00-\u9fff]+", "_", value or "telegram-file")
    return value[:160].strip("._") or "telegram-file"

def gh(args: list[str], *, capture: bool = True) -> str:
    env = dict(os.environ, GH_TOKEN=GH_TOKEN)
    p = subprocess.run(["gh", *args], check=True, text=True, capture_output=capture, env=env)
    return p.stdout.strip() if capture else ""

def api(method: str, path: str, body=None):
    import urllib.request
    req = urllib.request.Request(COLLECTOR_URL + path,
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={"Content-Type":"application/json", "X-GitHub-Token":ADMIN_TOKEN})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode())

def sync_resource(post_url: str, release_url: str):
    if not (ADMIN_TOKEN and COLLECTOR_URL):
        print("INFO: admin token/collector URL not configured; DB link sync skipped.")
        return
    try:
        sources = api("GET", "/admin/private-sources")
        source = next((x for x in sources if x.get("source_url") == post_url), None)
        if not source:
            print(f"INFO: no matching pending resource for {post_url}; upload remains in Releases.")
            return
        result = api("PATCH", "/admin/resources?id=" + str(source["resource_id"]),
                     {"resource_url": release_url})
        print("DB link updated:", result.get("id", source["resource_id"]))
    except Exception as exc:
        print("WARNING: release uploaded, but DB link sync failed:", str(exc)[:300])

def release_tag(channel: str, message_id: int) -> str:
    return "tg-" + re.sub(r"[^a-z0-9-]+", "-", channel.lower())[:30] + "-" + str(message_id)

async def main():
    if not CHANNELS:
        raise RuntimeError("Set TELEGRAM_MIRROR_CHANNELS to an explicit comma-separated allowlist.")
    client = TelegramClient(StringSession(SESSION), int(API_ID), API_HASH)
    await client.connect()
    if not await client.is_user_authorized():
        raise RuntimeError("Telegram session expired; regenerate TELEGRAM_SESSION.")
    mirrored = 0
    try:
        for channel in CHANNELS:
            entity = await client.get_entity(channel)
            async for msg in client.iter_messages(entity, limit=100):
                if not msg.media or not msg.file:
                    continue
                size = int(msg.file.size or 0)
                original_name = msg.file.name or f"telegram-{msg.id}"
                suffix = Path(original_name).suffix.lower()
                if suffix not in ALLOWED:
                    continue
                if size <= 0 or size > MAX_BYTES:
                    print(f"SKIP size {size}: @{channel}/{msg.id} {original_name}")
                    continue
                tag = release_tag(channel, msg.id)
                title = (msg.message or original_name).strip().splitlines()[0][:100] or original_name
                post_url = f"https://t.me/{channel}/{msg.id}"
                notes = (
                    f"来源频道：@{channel}\n\n原始消息：[Telegram 原帖]({post_url})\n\n"
                    "由尤湖沿资源采集流程归档。请尊重原作者许可及软件分发条款。"
                )
                try:
                    gh(["release", "view", tag, "--repo", REPO])
                    exists = True
                except subprocess.CalledProcessError:
                    exists = False
                if not exists:
                    gh(["release", "create", tag, "--repo", REPO, "--title", title, "--notes", notes])
                with tempfile.TemporaryDirectory() as td:
                    path = Path(td) / safe_name(original_name)
                    await client.download_media(msg, file=str(path))
                    if not path.exists() or path.stat().st_size == 0:
                        print("SKIP empty download:", post_url)
                        continue
                    if path.stat().st_size > MAX_BYTES:
                        print("SKIP over GitHub limit:", post_url)
                        continue
                    hasher = hashlib.sha256()
                    with path.open("rb") as stream:
                        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                            hasher.update(chunk)
                    digest = hasher.hexdigest()
                    asset_names = gh(["release", "view", tag, "--repo", REPO, "--json", "assets", "--jq", ".assets[].name"]).splitlines()
                    if path.name not in asset_names:
                        gh(["release", "upload", tag, str(path), "--repo", REPO])
                    asset_url = f"https://github.com/{REPO}/releases/download/{tag}/{path.name}"
                    release_url = asset_url if len([x for x in asset_names if x]) == 0 else f"https://github.com/{REPO}/releases/tag/{tag}"
                    sync_resource(post_url, release_url)
                    print(json.dumps({"channel":channel,"message_id":msg.id,"file":path.name,"bytes":path.stat().st_size,"sha256":digest,"url":release_url}, ensure_ascii=False))
                    mirrored += 1
        print(f"Completed. Newly processed attachments: {mirrored}")
    finally:
        await client.disconnect()

if __name__ == "__main__":
    import asyncio
    asyncio.run(main())

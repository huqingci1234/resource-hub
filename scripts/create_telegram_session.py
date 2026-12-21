"""Run once on a trusted computer to create a Telegram StringSession.
Never commit or share the printed session string. Save it as the GitHub Actions
repository secret TELEGRAM_SESSION.
"""
import os
from telethon.sync import TelegramClient
from telethon.sessions import StringSession

api_id = int(input("Telegram API ID: ").strip())
api_hash = input("Telegram API HASH: ").strip()
with TelegramClient(StringSession(), api_id, api_hash) as client:
    print("\nSave this value privately as TELEGRAM_SESSION:\n")
    print(client.session.save())

# Telegram → GitHub Releases mirror

This workflow mirrors **authorized** attachments from an explicit Telegram channel allowlist into this repository's GitHub Releases. It does not mirror every post or bypass channel access controls.

## Required repository configuration

Repository **Settings → Secrets and variables → Actions**:

Secrets:
- `TELEGRAM_API_ID`
- `TELEGRAM_API_HASH`
- `TELEGRAM_SESSION` — Telethon user StringSession; generate once with `python scripts/create_telegram_session.py` on a trusted computer after installing Telethon. Never commit this value.
- `GITHUB_ADMIN_TOKEN` — optional personal access token for syncing release links into the existing Neon resource-review records. It must authenticate as the repository owner.

The workflow is preconfigured for the existing collector channels `aya_app_tool`, `PPANZU`, and `yydsys`, and already points to the deployed Neon collector. Remove any channel that has not explicitly authorized redistribution of its files before enabling mirroring.

The workflow uses the built-in `GITHUB_TOKEN` to create Releases and upload assets; grant Actions read/write repository permissions.

## Behavior

- Runs every 30 minutes or manually from Actions → Telegram attachment mirror. Until the three Telegram secrets exist, scheduled runs exit cleanly without attempting a download.
- Scans up to the latest 100 messages per allowlisted channel.
- Mirrors supported installer/archive/document types only: APK, JAR, ZIP, 7Z, RAR, EXE, MSI, DMG, IPA, PDF, JSON, TXT, PY, JS.
- One release per Telegram post; keeps source-post attribution in release notes.
- Skips files larger than GitHub's 2 GiB per-asset limit.
- Prints SHA-256 for each uploaded asset.
- If `GITHUB_ADMIN_TOKEN` is configured, updates the matching resource's download URL in Neon while leaving its review status unchanged. Without this optional token, files still publish to Releases but the app's resource record is not updated automatically.

## Important

A Telegram user session is required to download channel media reliably. Keep it in Actions Secrets only. Do not redistribute copyrighted or otherwise restricted files without permission. GitHub Releases are public when this repository is public.

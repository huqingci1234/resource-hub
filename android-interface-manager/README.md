# 尤湖沿科技资源分享 Android 工程

当前正式开发分支：`formal-release`

## Android 工程状态

- Android applicationId：`com.youhuyan.resourcehub`
- Android 入口：Java Activity
- 最低系统：Android 6.0（API 23）
- 目标架构配置：`arm64-v8a`
- 管理入口：尤湖沿科技资源审核后台
- 构建：GitHub Actions 使用本目录下的 Android Gradle 工程构建，不再用 Capacitor 临时生成 Android 工程替代本项目。

**当前实现**：资源首页由原生 Android Activity 展示，直接读取公开资源 JSON；管理审核页在应用内 WebView 打开。两部分均需要网络。后续仍需完善本地缓存、登录/授权安全方案、审核体验和真实设备端到端验收。

## APK 构建

工作流：`.github/workflows/build-interface-manager-apk.yml`

- `app-debug.apk`：用于开发验证，由 Android debug key 签名。
- `app-release-unsigned.apk`：Release 构建产物，当前没有正式签名，不可作为最终发布包。
- 正式签名需要安全提供并配置现有 keystore 文件与签名变量：
  - `RELEASE_STORE_FILE`
  - `RELEASE_STORE_PASSWORD`
  - `RELEASE_KEY_ALIAS`
  - `RELEASE_KEY_PASSWORD`

GitHub Actions 正式签名配置使用以下 Repository Secrets：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。签名材料和密码不得写入仓库或聊天消息。用户提到的“GLP3”只有在确认它确实是 alias 后，才应填入 `ANDROID_KEY_ALIAS`；不能把它误当作 keystore 文件或密码。

## Telegram 采集与审核

- 来源：公开频道 `https://t.me/s/aya_app_tool`
- 定时采集脚本：`scripts/collect_telegram.py`
- 队列：`telegram-pending.json`
- 审核页面：`telegram-review.html`
- 已批准的公开数据：`approved-resources.json`

采集内容默认标记为 `pending`，不会自动公开。管理员审核、修改后批准，才写入公开资源数据。Telegram 原帖地址只留在待审核记录中，公开页面不渲染该来源链接。

定时任务每 30 分钟执行。GitHub Actions 的 schedule 只会在默认分支生效；当前分支完成验收并合并到默认分支后，定时采集才会持续自动运行。

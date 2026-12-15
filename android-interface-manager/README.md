# 尤湖沿科技资源分享 Android 工程

当前正式开发分支：`formal-release`

## Android 工程状态

- Android applicationId：`com.youhuyan.resourcehub`
- Android 入口：Java Activity
- 最低系统：Android 6.0（API 23）
- 目标架构配置：`arm64-v8a`
- 管理入口：尤湖沿科技资源审核后台
- 构建：GitHub Actions 使用本目录下的 Android Gradle 工程构建，不再用 Capacitor 临时生成 Android 工程替代本项目。

**当前仍是原生 Activity + WebView 的过渡实现**：页面主体仍从 GitHub Pages 加载，需要网络；这不等于最终完成的全原生、离线可用客户端。后续正式开发仍需完成原生资源列表、登录/授权安全方案、审核流程和端到端安装验证。

## APK 构建

工作流：`.github/workflows/build-interface-manager-apk.yml`

- `app-debug.apk`：用于开发验证，由 Android debug key 签名。
- `app-release-unsigned.apk`：Release 构建产物，当前没有正式签名，不可作为最终发布包。
- 正式签名需要安全提供并配置现有 keystore 文件与签名变量：
  - `RELEASE_STORE_FILE`
  - `RELEASE_STORE_PASSWORD`
  - `RELEASE_KEY_ALIAS`
  - `RELEASE_KEY_PASSWORD`

签名材料和密码不得写入仓库或聊天消息。用户提到的“GLP3”需要确认它是现有 keystore 文件名、alias，还是签名配置标识后才能使用，不能凭名称猜测。

## Telegram 采集与审核

- 来源：公开频道 `https://t.me/s/aya_app_tool`
- 定时采集脚本：`scripts/collect_telegram.py`
- 队列：`telegram-pending.json`
- 审核页面：`telegram-review.html`
- 已批准的公开数据：`approved-resources.json`

采集内容默认标记为 `pending`，不会自动公开。管理员审核、修改后批准，才写入公开资源数据。Telegram 原帖地址只留在待审核记录中，公开页面不渲染该来源链接。

定时任务每 30 分钟执行。GitHub Actions 的 schedule 只会在默认分支生效；当前分支完成验收并合并到默认分支后，定时采集才会持续自动运行。

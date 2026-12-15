# 尤湖沿科技资源分享 Android 工程

当前正式开发分支：`formal-release`

## Android 工程

- Android applicationId：`com.youhuyan.resourcehub`
- Android 入口：原生 Java Activity
- 最低系统：Android 6.0（API 23）
- 目标架构：`arm64-v8a`
- 管理入口：应用内打开尤湖沿科技资源审核后台
- 构建：GitHub Actions 使用本目录下的 Android Gradle 工程，不用 Capacitor 临时生成的网页壳代替。

资源首页从 Neon 的公开只读接口读取已发布内容；管理页面通过 Neon Auth 登录，并通过 Neon Data API 操作资源。访客不需要登录，只有管理员可以审核、编辑和发布。Telegram 原帖来源字段保存在受 RLS 保护的 `resource_private_sources` 表中，公开接口不返回私有来源字段；若没有独立下载地址，公开资源卡片会显示“打开资源”按钮跳转到 Telegram，但不会把原始 URL 作为页面文字展示。

## 资源与采集后端

- Neon 数据库：`resources`（us-east-2）
- 公共资源接口：`https://br-late-resonance-bexbdj4j-tgcollector.compute.c-9.us-east-2.aws.neon.tech/resources`
- 健康检查：`https://br-late-resonance-bexbdj4j-tgcollector.compute.c-9.us-east-2.aws.neon.tech/health`
- Telegram 来源：`@aya_app_tool`
- Neon Function：`tgcollector`
- 定时触发：每 30 分钟执行一次
- 新采集内容进入数据库 `resources` 表，状态为 `pending`；来源链接和附件备注进入私有表 `resource_private_sources`。
- 只有管理员批准后状态变成 `published`，网站和 Android APP 的公开接口才会返回该资源。

函数源代码位于 `neon-functions/telegram-collector/`，打包工作流为 `.github/workflows/bundle-neon-telegram.yml`。函数使用 Neon Function 的私有环境变量连接数据库，不在网页或 APK 中放数据库密码。

## APK 构建与签名

工作流：`.github/workflows/build-interface-manager-apk.yml`

- `app-debug.apk`：开发安装验证包，由 Android debug key 签名。
- `app-release-unsigned.apk`：未配置正式签名时的 Release 构建产物，不能作为最终发布包。
- 正式签名使用 GitHub Actions Repository Secrets：
  - `ANDROID_KEYSTORE_BASE64`
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`

签名材料和密码不得写入仓库或聊天消息。用户提到的“GLP3”只有在确认它确实是现有 keystore 的 alias 后，才填入 `ANDROID_KEY_ALIAS`；不能把它误当成 keystore 文件或密码。

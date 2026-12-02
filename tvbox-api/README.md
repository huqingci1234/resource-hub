# 尤湖沿在线影视接口（独立目录）

本目录只新增影视接口文件，不修改 resource-hub 原有网页、资源、文章或接口。

## 自动更新

- 上游：Lightconer/tvbox-ysc-config 的公开聚合 JSON。
- GitHub Actions 每 6 小时检查并同步一次；上游本身约每 12 小时更新。
- 只下载并解析 JSON，不执行上游提供的 JS、PY、JAR 或 spider。
- 下载失败或 JSON 格式异常时保留上次有效文件。
- 输出文件：`output/tvbox.json`（聚合配置）、`output/4k.json`（4K 小盒子配置）、`output/status.json`（更新时间与状态）。

## 使用地址

部署工作流首次成功后，地址为：

- 聚合配置：`https://raw.githubusercontent.com/huqingci1234/resource-hub/main/tvbox-api/output/tvbox.json`
- 4K 配置：`https://raw.githubusercontent.com/huqingci1234/resource-hub/main/tvbox-api/output/4k.json`

将对应地址粘贴到影视仓、TVBox 或兼容 OK影视的「配置地址/单仓地址」位置。不同软件的魔改版本对站点类型、扩展字段和播放器支持不完全相同，不能保证所有功能完全一致。

## 重要说明

1. 这是对公开第三方配置的定时镜像，不是影视内容托管服务。源站可能失效、变更或出现广告，不能保证每个条目都有真实 4K 画质，也不能保证无博彩推广。
2. 聚合源包含部分依赖客户端内置采集器或扩展的站点；本项目不下载、不执行远程脚本或 JAR。部分站点因此可能无法在所有客户端工作。
3. 上游配置里的弹幕地址是 `127.0.0.1` 本机地址，不能供互联网用户使用；同步时不会伪装成可用的远程弹幕服务。真正跨软件弹幕还需要部署独立弹幕 API，并由播放器支持相应协议。该部分尚未部署。
4. 仅用于个人测试；请遵守所在地区法律及各内容平台条款。

## 手动更新

进入 GitHub 仓库 Actions，选择「Update TVBox Online Config」，点击 Run workflow。

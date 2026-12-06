# lubin776 外部资源索引镜像

本目录用于定期保存上游公开发布的索引清单，和本仓库原有的 `tvbox-api/` 镜像相互独立。

## 上游来源

- 项目仓库：https://github.com/lubin776/tvbox-api-backup
- 项目页面：https://lubin776.github.io/tvbox-api-backup/
- 备用页面：https://0.12yue.de5.net/
- 备用页面：https://0.cdz.qzz.io/

## 镜像文件

- `api_list.json`、`apilinks.txt`：点播接口索引
- `cjlist.txt`：采集站索引
- `livelist.txt`：直播源索引
- `pylist.txt`：Py 站索引
- `status.json`：最近一次同步时间、来源和各文件同步状态

## 自动更新

GitHub Actions 已配置每天 UTC 01:23 定时同步，并支持手动运行。注意：GitHub 的 schedule 事件只会从默认分支上的工作流触发；目前本功能只提交在 `external-resource-collector` 分支、尚未合并到默认分支，因此现在请在 Actions 中选择此分支并手动运行「Sync external TVBox indexes」。如果以后将该分支合并/设为默认分支，定时任务才会自动生效。同步脚本只读取公开索引文件；不会执行或下载上游的远程 JS、PY、JAR、spider 等代码。单纯同步到索引不代表每条地址都能访问、能播放或具有特定画质。

## 来源与许可说明

上游仓库标注 GPL-3.0。此目录保留上游仓库链接和逐文件原始来源；本目录同步的是上游公开索引数据，不复制其网站页面或自动化程序。上游清单中的第三方 URL 仍归各自服务提供者管理，使用前请自行核实其授权、隐私与当地法律要求。发现侵权或失效条目应停止分发并移除。

本目录中的同步脚本为尤湖沿科技独立编写，不是上游脚本的复制或修改版本。

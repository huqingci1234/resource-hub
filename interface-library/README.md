# 尤湖沿接口管家（第一阶段预览）

- 公开页面：`https://huqingci1234.github.io/resource-hub/interface-library/`
- 管理页面：`https://huqingci1234.github.io/resource-hub/interface-library/admin.html`
- 数据文件：`interface-library/data.json`

## 当前预览功能
- 自由添加类目；每个类目可写长文本、多段说明和多个网址。
- 公开页面自动识别网址，显示蓝色可点击链接。
- 访客免登录浏览、搜索、复制；没有管理按钮。
- 管理页需要管理者自己的 GitHub Fine-grained Token，且只授予本仓库 Contents: Read and write。
- 令牌只在当前页面会话中使用，不写入仓库文件。不要分享令牌。

## 重要说明
这是先供手机/电脑预览的网页管理原型，不是最终安卓 APK。GitHub Pages 静态页面本身不能安全地替用户保存数据；管理者授权后由浏览器直接调用 GitHub Contents API 更新本仓库的 `data.json`。公开页面只读取 JSON，不需要登录。

## 安卓 APK
APK 需要独立的原生壳和安全授权流程。不能把管理者 Token 固定写入 APK。此目录是第一阶段可视化预览和数据结构；APK 构建及安装包验证需单独完成。

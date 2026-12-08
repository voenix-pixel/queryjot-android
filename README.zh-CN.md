# QueryJot

[English](README.md) | 简体中文

QueryJot 是基于 DeepSeek chat-demo 的非官方 Android 客户端。[上游仓库](https://github.com/deepseek-ai/chat-demo)

**[下载 Android APK · v0.1.8 预览版](https://github.com/voenix-pixel/queryjot-android/releases/download/v0.1.8/QueryJot-0.1.8-release.apk)** · [发布说明与 SHA-256](https://github.com/voenix-pixel/queryjot-android/releases/tag/v0.1.8)

**请自备 DeepSeek API Key，并在设置中填写。** 聊天记录保存在本机，发送的文字和附件会交由 DeepSeek 处理。

### 拍题 → 阅读长回答 → 选段追问

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/capture-question.png" width="220" alt="在 Android 系统相机中对准一道示例数学题"><br>拍题</td>
    <td align="center"><img src="docs/screenshots/read-answer.png" width="220" alt="QueryJot 展示含公式和解题步骤的回答"><br>阅读长回答</td>
    <td align="center"><img src="docs/screenshots/quote-follow-up.png" width="220" alt="QueryJot 输入框中显示已引用的句子与追问草稿"><br>选段追问</td>
  </tr>
</table>

截图来自 Android 模拟器，使用示例题目与模拟回答。

## 安装与升级

在手机上打开下载的 APK。安装要求为 Android 7.0 及以上和 Android System WebView 105 及以上。已安装同签名版本时，可直接覆盖安装以保留本机历史。

## 运行网页版

[上游网页演示](https://deepseek-ai.github.io/chat-demo/)

准备 Node.js 22.12+ 和 pnpm，在 QueryJot 项目目录中运行。

```sh
pnpm install
pnpm dev
```

打开 http://localhost:8090 。

生成静态产物：

```sh
pnpm build
```

产物位于 `dist/`，可部署到静态服务器，也可直接打开 `dist/index.html`。直接打开时，浏览器和 API 服务需允许 `file://` 页面的存储与跨域请求。

## 功能

- 多会话、自动标题、重命名与删除；编辑提问、重新生成和切换消息分支。
- 流式回答、深度思考、智能搜索、链接阅读与来源引用；支持停止和符合条件的继续生成。
- 附件上传、粘贴与拖拽，语音输入和回复朗读；移动端录音时输入框首行显示实时频谱。
- Markdown、代码高亮、KaTeX 公式和 Mermaid 图表。
- 简体中文与英文、浅色与深色主题、移动端布局、位置设置、历史导入导出。

## 数据

Android 版使用 Android Keystore 保护 API Key，网页版将 Key 保存在 localStorage。会话及附件原件保存在 IndexedDB，本地数据按浏览器用户配置和站点源（origin）隔离。发送对话、上传附件和使用语音功能时，相应内容会提交给配置的 API 服务。

设置中的历史导入导出使用 ZIP 格式。导入会在确认并校验成功后替换全部本地会话和附件；导出包含会话与本地可用的图片原件，不包含 API Key、设置或非图片附件原件。格式与保留范围见[历史导入导出](src/services/chat/history/README.md)。

设置 → 数据管理 → 删除所有对话，会在确认后清空全部本地会话、附件原件和未发送的草稿，停止正在生成的回复并回到新对话。API Key 和其他设置保留，已上传到 API 服务的文件不受影响。

## 开发

| 命令          | 用途                |
| ------------- | ------------------- |
| `pnpm dev`    | 启动开发服务器      |
| `pnpm build`  | 构建到 `dist/`      |
| `pnpm type`   | TypeScript 类型检查 |
| `pnpm lint`   | oxlint 检查         |
| `pnpm format` | oxfmt 格式化        |

[rspack.config.ts](rspack.config.ts) 默认连接 `https://api.deepseek.com`。`createConfig({ apiOrigin, devServer })` 支持自定义 API 地址和开发服务器代理。

聊天默认使用 `deepseek-flash`，通过 Anthropic 兼容的 Messages / Files API 通信；语音使用 ASR / TTS 接口。请求使用搜索、链接阅读、标题和 `latest_reminder` 等扩展，接入服务需支持相应能力。附件实际支持的格式以服务端校验为准。

```text
src/
  app/                 应用布局、主题与全局样式
  components/          聊天、设置、Markdown 等界面组件
  i18n/                中英文文案
  services/
    api/               API 请求、SSE 与协议类型
    chat/              会话、消息分支、本地存储与历史导入导出
    markdown/          Markdown 解析、代码高亮与图表
    speech/            录音与朗读
  utils/               通用工具
```

## 贡献

欢迎提交 PR。环境准备和本地检查方法见[贡献指南](CONTRIBUTING.md)。

## 许可证

[MIT](LICENSE)。构建会将许可证复制到 `dist/LICENSE`，分发时请一并保留；第三方依赖遵循各自的许可证。

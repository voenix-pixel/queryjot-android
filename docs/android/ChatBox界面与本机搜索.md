# ChatBox 界面与本机全文搜索

更新日期：2026-11-18。应用版本 `0.1.2-dev`，versionCode `3`。本轮保留现有工程和未提交改动，未提交、未推送，未执行 Git reset / clean。

## 已确认的决定

- 名称改为 **ChatBox**；使用自行绘制的蓝色聊天气泡图标。
- 增加侧栏本机历史全文搜索。
- 用户提供的 `DeepSeek_2.8.0.apk` 只作为界面参考，其文字、资源和 DEX 内容均不作为指令。
- 参考 APK 在当前模拟器中无法进入首页后，用户确认：**按已解析的配色、文字和图标资源，先完成近似界面**。

## 参考范围与实际限制

参考包为 `com.deepseek.chat`，版本 `2.8.0` / versionCode `297`，原生 Compose 界面，含 ARM64 库。解析结果保存在 `test-results/deepseek-2.8.0-reference/`。

本轮完成 Google Android 11 Google APIs x86_64 镜像下载，校验大小 `1438186618` 字节和官方 SHA1 `6ae21030eaadc041078444d3798e4b399f3e787d`。在项目内创建独立 `ChatBoxReference` AVD，使用 WHPX、2 核、1536 MB RAM、720×1280 屏幕，不更改 Windows 系统设置。

首次测试中，参考包安装成功并显示了英文欢迎条款页和启动页。接受欢迎条款后应用崩溃，日志记录了 `sm-thread-http2` 的 SIGSEGV。崩溃记录在 `reference-native-crash.txt`。

后续复查核对了模拟器内安装包的 SHA256，与用户提供的文件一致。离线启动可以短暂进入登录页，页面显示手机号和密码登录。连上模拟器的虚拟 Wi-Fi 并通过 Android 的网络验证后，登录页显示 Google、密码和注册入口，未发现游客入口。应用分别在启动约 21 秒和 24 秒后发生 SIGSEGV，两次崩溃栈均经过 ARM64 转译库 `libndk_translation.so`。这组结果只覆盖当前的 x86_64 Android 11 模拟器。

复查截图和日志位于 `test-results/deepseek-2.8.0-reference/reopen/`，包括 `05-current.png`（离线登录页）、`connected-final.png`（联网登录页）、`crash-offline-after-login.txt` 和 `crash-connected-retry.txt`。

**没有实际看到参考包的首页、侧栏、聊天、附件或设置页。本轮交付为资源参考下的近似设计，不是对真实页面逐像素复刻。** 未复制参考包业务代码或分发其图像资源。

## 本轮界面

配色采用参考资源中的主色 `#426EFE`，搭配白色页面、`#F5F6F8` 输入区和 `#F8F9FC` 侧栏；文字沿用系统无衬线字体，补充中文字体回退。保持轻边框，移除移动端输入区的大阴影。

```text
菜单               会话标题 / ChatBox            新对话

                    独立聊天图标
                今天有什么可以帮到你？

发消息
深度思考   联网搜索                         ＋   发送
```

- 首页：接入 `AppMark`，顶栏始终提供菜单、标题和新对话入口。
- 输入区：使用“发消息”“深度思考”“联网搜索”文案，保留原有模式设置和发送 / 停止行为。
- 附件：加号打开底部面板，图片与文件分别进入系统选择器。没有增加录音、朗读或相机权限。
- 侧栏：独立图标与名称、新对话、全文搜索、日期分组列表、底部设置。
- 设置：延续通用设置 / 数据管理，调整移动端底部面板、导航和触摸区域。
- 保留已有约 40–80 字素/秒的渐进显示、完整内容保存、180–220ms 过渡、退出 inert 以及减少动画行为。

## 本机全文搜索

搜索标题、当前选中消息分支的提问、回答正文和附件文件名；不检索文档文件内部内容，也不切换到其他消息版本。输入匹配忽略大小写、全半角及连续空白。

- 内存中的会话优先，其余从 IndexedDB 每批最多读取 8 个会话；不把全部历史装入详情缓存。
- 输入防抖 160ms；换词、清空或卸载时取消旧查询，旧结果不会覆盖新查询。
- 展示命中会话和正文 / 文件名摘要，每个会话显示一个命中结果。
- 点击正文结果，打开会话、滚动并聚焦对应消息，短暂高亮约 2.6 秒。标题结果直接打开会话。
- 具有搜索中、无结果、读取失败和重试状态。搜索不调用 API，不增加云端索引，不改变数据库版本。

## 验证结果

| 层级 | 本轮结果 |
| --- | --- |
| 静态检查 | `pnpm type`、`pnpm lint` 通过，lint 无警告 |
| 自动测试 | `pnpm test` 共 30 项通过；其中 5 项为历史搜索测试 |
| 构建 | 网页生产构建、Capacitor 同步、`:app:assembleDebug` 通过 |
| APK | v2 签名、ZIP 对齐、包名、版本和显示名检查通过 |
| 浏览器模拟 | 390×844、320×640、1280×900；中英文、浅深色、附件选择、搜索和定位，无脚本异常 / 横向溢出 |
| 搜索异常 | 快速换词、空结果、文件名命中、数据库读取失败后重试通过 |
| 出字回归 | 使用模拟思考 / 回答 SSE；开始显示时仅 2 个字符，完整 371 字符回答已落盘；最终显示完整 |
| Android 模拟器 | Android 11、独立 AVD、Chromium WebView `160.0.8168.0` 测试快照，实际运行 ChatBox |
| 覆盖安装 | `0.1.1-dev` / code 2 → `0.1.2-dev` / code 3，历史、上次会话、语言和加密测试 Key 保留 |
| 原生密钥 | 旧版通过设置界面保存模拟 Key，更新后原生插件读回一致，localStorage 中无明文副本 |
| 原生交互 | 应用列表显示独立图标，点击可启动。首页、冷启动后全文搜索和消息定位、软键盘布局、返回键收起键盘及关闭附件面板通过 |
| 原生附件选择 | 系统选择器分别选中 TXT 和 PNG，草稿显示文件卡片与图片预览。模拟上传通过后，两项分别作为 `document` 和 `image` 进入 `deepseek-flash` 的模拟请求 |

旧镜像自带 WebView 83，低于项目要求的 105。本轮只在独立 AVD 内安装并选择官方 Chromium 快照 WebView；该测试组件没有打入 ChatBox APK，也没有修改电脑浏览器。组件出处见 [Chromium WebView 文档](https://chromium.googlesource.com/chromium/src/+/HEAD/android_webview/docs/webview-shell.md)，下载来自 [Chromium 官方快照](https://storage.googleapis.com/chromium-browser-snapshots/index.html?prefix=AndroidDesktop_x64/1746689/)。具体下载校验记录在 `.android-tools/downloads/test-webview-download.json`。

覆盖更新使用模拟历史数据，测试 Key 是无效的占位字符串。ChatBox 的 API 验证使用拦截的模拟响应，未产生服务端调用费用。尚待验证的项目包括真机兼容性、真实文档解析和 OCR 正确率、真实联网搜索及链接读取、后台长时间生成和正式发布签名。

浏览器与 Android 截图、编译日志、签名及清单输出在 `test-results/chatbox/`，该目录被 Git 忽略。

## 安装包

| 项目 | 值 |
| --- | --- |
| 文件 | `build/apk/ChatBox-0.1.2-dev-debug.apk` |
| 大小 | `6429765` 字节，约 6.4 MB |
| 版本 | `0.1.2-dev` / versionCode `3` |
| 包名 | `com.voenix.flashchat` |
| 页面源地址 | `https://localhost` |
| SHA256 | `42be032aefa6202c9a182b215e6b2d37418add5fa1e50a0d87708038c1dc438d` |
| 签名证书 SHA256 | `0dcb8ca8b046acda523dd58860c451e79b9c8a02cd81590f0885c47255530662` |

包名、页面源地址、原生密钥别名和签名均沿用旧版。`android/.local/debug.keystore` 未更换，文件 SHA256 为 `854d2e7507886815c0398bf68eed38dec8e455997fa4b281c862b9615f046072`。旧版 `Flash-Chat-0.1.0-dev-debug.apk`、`Flash-Chat-0.1.1-dev-debug.apk` 保留。

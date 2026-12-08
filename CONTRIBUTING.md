# Contributing to QueryJot

Bug fixes and focused improvements are welcome. 欢迎提交缺陷修复和范围明确的改进。

## Get started / 本地启动

Node.js 24 and pnpm 11.25.0 match CI. Clone the repository and run these commands from its root.

使用与 CI 一致的 Node.js 24 和 pnpm 11.25.0。克隆仓库后，在项目根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:8090. To send a live chat, enter your own DeepSeek API key in Settings.

打开 http://localhost:8090 。仅发送真实对话时，才需要在设置中填写自己的 DeepSeek API Key。

## Local checks / 本地检查

Run these checks before opening a PR. 提交 PR 前运行以下检查。

```sh
pnpm type
pnpm lint
pnpm test
pnpm build
```

For Android changes, use JDK 21 and Android SDK Platform 36 to build a debug APK and test on an emulator or device. 涉及 Android 的改动请用 JDK 21 和 Android SDK Platform 36 构建调试包，在模拟器或测试手机验证。[Android 构建指南](docs/android/构建与调试.md)

## Report an issue / 提 Issue

Check for an existing issue first. Include the steps to reproduce, the expected result, the actual result, and any relevant QueryJot, Android, and WebView versions. Use sample conversations and redact API keys and private chat content from screenshots and logs.

先搜索已有 Issue。报告缺陷时，请附复现步骤、预期结果、实际结果，以及相关的 QueryJot、Android 和 WebView 版本。请使用示例会话，并从截图和日志中移除 API Key 与私人聊天内容。

[Browse issues / 查看已有 Issue](https://github.com/voenix-pixel/queryjot-android/issues) · [New issue / 新建 Issue](https://github.com/voenix-pixel/queryjot-android/issues/new)

## Open a pull request / 提 PR

Fork the repository, branch from `main`, and open a PR against `voenix-pixel/queryjot-android:main`. Describe what changed and how you tested it. For UI changes, attach screenshots using sample data.

Fork 仓库后从 `main` 创建分支，向 `voenix-pixel/queryjot-android:main` 提交 PR。请说明改动和验证方法。界面改动可附使用示例数据的截图。

GitHub Actions runs `Web and Android checks` with a read-only repository token. The job checks types, lint, tests, the web build, and unsigned Android compilation. It must pass against the latest `main` before merging. The maintainer signs release APKs locally.

GitHub Actions 使用只读的仓库令牌运行 `Web and Android checks`，执行类型检查、Lint、测试、Web 构建和 Android 无签名构建。合并前须基于最新的 `main` 通过检查。发布 APK 由维护者在本地签名。

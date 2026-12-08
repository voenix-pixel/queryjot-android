# Contributing to QueryJot

Bug fixes and focused improvements are welcome. Fork the repository, branch from `main`, and open a pull request against `voenix-pixel/queryjot-android:main`. Describe what changed, how you tested it, and any device or WebView version needed to reproduce the behavior. Screenshots are helpful for UI changes. Use sample conversations and redact API keys or personal chat content from reports and attachments.

## Local checks

Use Node.js 22.12 or later and pnpm 11.25.0. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm type
pnpm lint
pnpm test
pnpm build
```

For Android changes, use JDK 21 and Android SDK Platform 36. On Windows, see the [Android build guide](docs/android/构建与调试.md) for a debug APK you can install on a test device. GitHub Actions checks the web build, types, lint, unit tests, and unsigned Android release compilation on pull requests to `main`.

## 提交贡献

欢迎提交缺陷修复和范围明确的改进。从 `main` 拉出分支，向 `voenix-pixel/queryjot-android:main` 提交 PR。请说明改动、验证方法和复现所需的设备或 WebView 版本。界面改动可附截图。请使用示例会话，并从问题报告、截图和日志中移除 API Key 和私人聊天内容。

提交前运行上面的本地检查。涉及 Android 时，请按[构建指南](docs/android/构建与调试.md)制作调试包，在模拟器或测试手机验证相关流程。

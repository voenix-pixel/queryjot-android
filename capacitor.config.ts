import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.voenix.flashchat',
  appName: 'QueryJot',
  webDir: 'dist',
  // 固定本地 origin，覆盖安装时继续读取同一份 IndexedDB。
  server: { hostname: 'localhost', androidScheme: 'https' },
  android: { allowMixedContent: false, minWebViewVersion: 105 },
  // 保留 fetch 的真实字节流；通用 HTTP 自动转换可能缓冲完整回答。
  plugins: {
    CapacitorHttp: { enabled: false },
    // 由原生层统一避开系统栏、刘海和键盘，弹窗也使用同一可见区域。
    SystemBars: { insetsHandling: 'native', initialViewportFitValueHint: 'contain' },
  },
}

// eslint-disable-next-line import/no-default-export
export default config

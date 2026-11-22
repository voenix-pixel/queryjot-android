import { createRoot } from 'react-dom/client'
import { App } from './app/App.js'
import { setupTheme } from './app/theme.js'
import { ensureKatex } from './services/markdown/katex.js'
import { initializeSettings } from './services/settings.js'
import { isNativeAndroid } from './platform/runtime.js'
import { showToast } from './components/base/toastState.js'
import './app/theme.css'
import './app/global.css'

ensureKatex()
setupTheme()

void initializeSettings()
  .catch(() => showToast({ key: 'apiKeyLoadFailed', type: 'error' }))
  .then(() => {
    createRoot(document.getElementById('root') as HTMLElement).render(<App />)
    if (isNativeAndroid()) {
      void import('./platform/android.js')
        .then(({ setupAndroidApp }) => setupAndroidApp())
        .catch(() => showToast({ key: 'nativeSetupFailed', type: 'error' }))
    }
  })

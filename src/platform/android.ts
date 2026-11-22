import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { dismissTopLayer, hasOpenDismissLayer } from './dismissal.js'
import { showToast } from '../components/base/toastState.js'
import { closeSearchPanel, useSearchPanel } from '../components/search/searchPanelState.js'
import { closeMobileSider, useMobileSider } from '../components/sider/mobileSiderState.js'
import { flushChatPersistence, newChat, useChatStore } from '../services/chat/store.js'
import { classifyNavigation, resolveBackAction } from './navigation.js'

let initialization: Promise<void> | undefined

/** 只在原生 Android 启动时加载，监听器不随 React 组件重渲染反复注册。 */
export const setupAndroidApp = (): Promise<void> => {
  initialization ??= (async () => {
    await App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        flushChatPersistence()
      }
    })
    await App.addListener('backButton', () => {
      const focused = document.activeElement
      const action = resolveBackAction({
        modalOpen: hasOpenDismissLayer(),
        searchOpen: useSearchPanel.getState().entry !== null,
        drawerOpen: useMobileSider.getState().open,
        editableFocused:
          focused instanceof HTMLElement && focused.matches('textarea, input:not([type="file"])'),
        conversationOpen: useChatStore.getState().activeId !== null,
        historyBusy: useChatStore.getState().importingHistory,
      })
      switch (action) {
        case 'modal':
          dismissTopLayer()
          break
        case 'search':
          closeSearchPanel()
          break
        case 'drawer':
          closeMobileSider()
          break
        case 'keyboard':
          ;(focused as HTMLElement).blur()
          break
        case 'home':
          newChat()
          break
        case 'wait':
          break
        case 'minimize':
          flushChatPersistence()
          void App.minimizeApp().catch(() => showToast({ key: 'nativeSetupFailed', type: 'error' }))
          break
      }
    })
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element)) {
        return
      }
      const anchor = event.target.closest<HTMLAnchorElement>('a[href]')
      if (!anchor || anchor.hasAttribute('download')) {
        return
      }
      const target = classifyNavigation(anchor.href, location.href)
      if (target.kind === 'internal') {
        return
      }
      event.preventDefault()
      if (target.kind === 'external') {
        void Browser.open({ url: target.url }).catch(() =>
          showToast({ key: 'nativeSetupFailed', type: 'error' })
        )
      }
    })
  })()
  return initialization
}

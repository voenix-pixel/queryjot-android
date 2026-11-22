type NavigationTarget =
  | { kind: 'internal' }
  | { kind: 'external'; url: string }
  | { kind: 'blocked' }

/** 外部网页交给浏览器；不让回答中的链接导航到有原生权限的本地页面。 */
export const classifyNavigation = (href: string, current: string): NavigationTarget => {
  try {
    const url = new URL(href, current)
    const page = new URL(current)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { kind: 'blocked' }
    }
    if (url.origin !== page.origin) {
      return { kind: 'external', url: url.href }
    }
    return url.pathname === page.pathname && url.search === page.search
      ? { kind: 'internal' }
      : { kind: 'blocked' }
  } catch {
    return { kind: 'blocked' }
  }
}

export const resolveBackAction = (state: {
  modalOpen: boolean
  searchOpen: boolean
  drawerOpen: boolean
  editableFocused: boolean
  conversationOpen: boolean
  historyBusy: boolean
}): 'modal' | 'search' | 'drawer' | 'keyboard' | 'home' | 'wait' | 'minimize' => {
  if (state.modalOpen) {
    return 'modal'
  }
  if (state.searchOpen) {
    return 'search'
  }
  if (state.drawerOpen) {
    return 'drawer'
  }
  if (state.editableFocused) {
    return 'keyboard'
  }
  if (state.historyBusy) {
    return 'wait'
  }
  return state.conversationOpen ? 'home' : 'minimize'
}

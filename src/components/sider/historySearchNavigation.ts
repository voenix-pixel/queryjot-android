import { create } from 'zustand'
import { selectSession } from '../../services/chat/store.js'
import type { HistorySearchHit } from '../../services/chat/search.js'
import { closeMobileSider } from './mobileSiderState.js'

type Target = { sessionId: string; messageId: string; token: number }
export const useHistorySearchNavigation = create(() => ({ target: null as Target | null }))
let token = 0

export const openHistorySearchHit = (hit: HistorySearchHit) => {
  selectSession(hit.session.id)
  useHistorySearchNavigation.setState({
    target: hit.messageId
      ? { sessionId: hit.session.id, messageId: hit.messageId, token: ++token }
      : null,
  })
  closeMobileSider()
}

export const clearHistorySearchTarget = (expectedToken?: number) => {
  const target = useHistorySearchNavigation.getState().target
  if (expectedToken === undefined || target?.token === expectedToken) {
    useHistorySearchNavigation.setState({ target: null })
  }
}

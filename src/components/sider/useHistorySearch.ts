import { useCallback, useEffect, useState } from 'react'
import { useChatStore } from '../../services/chat/store.js'
import { loadSession } from '../../services/chat/db.js'
import { searchHistory, type HistorySearchHit } from '../../services/chat/search.js'

type Result = { query: string; hits: HistorySearchHit[]; loading: boolean; error: boolean }
const EMPTY: Result = { query: '', hits: [], loading: false, error: false }

export const useHistorySearch = (text: string) => {
  const query = text.trim()
  const summaries = useChatStore((state) => state.sessions)
  const streamingCount = useChatStore((state) => Object.keys(state.streaming).length)
  const [result, setResult] = useState<Result>(EMPTY)
  const [revision, setRevision] = useState(0)
  const retry = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    if (!query) {
      setResult(EMPTY)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setResult({ query, hits: [], loading: true, error: false })
      void searchHistory(
        query,
        summaries,
        useChatStore.getState().sessionCache,
        loadSession,
        controller.signal
      )
        .then((hits) => {
          if (!controller.signal.aborted) {
            setResult({ query, hits, loading: false, error: false })
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setResult({ query, hits: [], loading: false, error: true })
          }
        })
    }, 160)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, summaries, streamingCount, revision])
  const current = !query
    ? EMPTY
    : result.query === query
      ? result
      : { ...EMPTY, query, loading: true }
  return { ...current, retry }
}

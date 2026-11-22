import { getVisibleMessages } from './branches.js'
import { toSessionSummary, type Session, type SessionSummary } from './types.js'

export type HistorySearchHit = {
  session: SessionSummary
  messageId: string | null
  preview: string
}

const normalize = (value: string) => value.normalize('NFKC').replace(/\s+/gu, ' ').trim()
const contains = (text: string, query: string) => normalize(text).toLowerCase().includes(query)

const previewAround = (text: string, query: string) => {
  const normalized = normalize(text)
  const index = normalized.toLowerCase().indexOf(query)
  let start = Math.max(0, index - 24)
  let end = Math.min(normalized.length, Math.max(index, 0) + query.length + 72)
  if (start > 0 && /[\uDC00-\uDFFF]/u.test(normalized[start])) {
    start += 1
  }
  if (end < normalized.length && /[\uD800-\uDBFF]/u.test(normalized[end - 1])) {
    end -= 1
  }
  return `${start ? '…' : ''}${normalized.slice(start, end)}${end < normalized.length ? '…' : ''}`
}

/** Search the conversation branch currently visible to the user, without changing it. */
export const findHistoryHit = (session: Session, rawQuery: string): HistorySearchHit | null => {
  const query = normalize(rawQuery).toLowerCase()
  if (!query) {
    return null
  }
  const summary = toSessionSummary(session)
  if (contains(session.title, query)) {
    return { session: summary, messageId: null, preview: '' }
  }
  for (const message of getVisibleMessages(session)) {
    const text =
      message.role === 'user'
        ? [message.content, ...message.files.map((file) => file.name)].join('\n')
        : message.blocks
            .filter((block) => block.type === 'text')
            .map((block) => block.text)
            .join('')
    if (contains(text, query)) {
      return { session: summary, messageId: message.id, preview: previewAround(text, query) }
    }
  }
  return null
}

/** Bound reads to eight sessions at a time; never fill the chat detail cache. */
export const searchHistory = async (
  rawQuery: string,
  summaries: SessionSummary[],
  cache: Record<string, Session>,
  load: (id: string) => Promise<Session | undefined>,
  signal?: AbortSignal
): Promise<HistorySearchHit[]> => {
  const query = normalize(rawQuery).toLowerCase()
  if (!query) {
    return []
  }
  const hits: HistorySearchHit[] = []
  for (let offset = 0; offset < summaries.length; offset += 8) {
    signal?.throwIfAborted()
    const batch = summaries.slice(offset, offset + 8)
    const results = await Promise.all(
      batch.map(async (summary): Promise<HistorySearchHit | null> => {
        if (contains(summary.title, query)) {
          return { session: summary, messageId: null, preview: '' }
        }
        const session = Object.hasOwn(cache, summary.id)
          ? cache[summary.id]
          : await load(summary.id)
        return session ? findHistoryHit({ ...session, ...summary }, query) : null
      })
    )
    signal?.throwIfAborted()
    hits.push(...results.filter((hit): hit is HistorySearchHit => hit !== null))
  }
  return hits
}

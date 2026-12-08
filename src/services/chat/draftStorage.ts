import { createId } from '../../utils/id.js'

export type DraftText = { text: string; quote: string; revision?: string }

const prefix = 'chat-demo:draft:v1:'
const newChatKey = prefix + 'new'
const sessionPrefix = prefix + 'session:'
const keyFor = (id: string | null) => (id === null ? newChatKey : sessionPrefix + id)

const localStorageOrUndefined = () => {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

const read = (raw: string | null): DraftText | undefined => {
  if (!raw) {
    return
  }
  try {
    const value = JSON.parse(raw) as Partial<DraftText> | null
    if (
      typeof value?.text === 'string' &&
      typeof value.quote === 'string' &&
      typeof value.revision === 'string' &&
      (value.text || value.quote)
    ) {
      return { text: value.text, quote: value.quote, revision: value.revision }
    }
  } catch {
    // 一条损坏的记录不影响其他会话的草稿。
  }
  return undefined
}

export const createDraftStorage = (storage = localStorageOrUndefined()) => ({
  load() {
    const drafts = new Map<string | null, DraftText>()
    if (!storage) {
      return drafts
    }
    try {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index)
        if (key && (key === newChatKey || key.startsWith(sessionPrefix))) {
          const draft = read(storage.getItem(key))
          if (draft) {
            drafts.set(key === newChatKey ? null : key.slice(sessionPrefix.length), draft)
          }
        }
      }
    } catch {
      // 浏览器禁用本地存储时，内存草稿仍可使用。
    }
    return drafts
  },

  save(id: string | null, { text, quote }: DraftText): string | undefined {
    if (!storage) {
      return
    }
    try {
      if (!text && !quote) {
        storage.removeItem(keyFor(id))
        return
      }
      const revision = createId()
      storage.setItem(keyFor(id), JSON.stringify({ text, quote, revision }))
      return revision
    } catch {
      // 存储失败时仍保留当前页面里的草稿。
      return undefined
    }
  },

  remove(id: string | null, revision?: string) {
    if (!storage) {
      return
    }
    try {
      const key = keyFor(id)
      // 较慢的历史保存不能清除用户随后新写的草稿。
      if (revision === undefined || read(storage.getItem(key))?.revision === revision) {
        storage.removeItem(key)
      }
    } catch {
      // 浏览器禁用存储时无须清理。
    }
  },

  clear() {
    if (!storage) {
      return
    }
    try {
      for (let index = storage.length - 1; index >= 0; index--) {
        const key = storage.key(index)
        if (key?.startsWith(prefix)) {
          storage.removeItem(key)
        }
      }
    } catch {
      // 其他设置与本机历史有独立的存储。
    }
  },
})

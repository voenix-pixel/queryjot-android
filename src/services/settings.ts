import { create } from 'zustand'
import type { TtsVoice } from './api/speech.js'
import { normalizeLocation, type UserLocation } from './location.js'
import { API_KEY_STORAGE_KEY, migrateApiKey } from '../platform/apiKeyStorage.js'
import { isNativeAndroid, nativeChatPreferences, nativeKeyStore } from '../platform/runtime.js'

export type Locale = 'zh-CN' | 'en-US'

/** 主题偏好；默认跟随系统 */
export type ThemePreference = 'light' | 'dark' | 'system'
export type ChatFontSize = 'small' | 'standard' | 'large'

/** 普通设置保存在 localStorage；Android 使用原生存储管理 API Key 和对话字号。 */
type Settings = {
  apiKey: string | null
  locale: Locale
  themePreference: ThemePreference
  chatFontSize: ChatFontSize
  location: UserLocation | null
  ttsVoice: TtsVoice
  thinking: boolean
  search: boolean
  siderCollapsed: boolean
}

const KEYS = {
  apiKey: API_KEY_STORAGE_KEY,
  locale: 'chat-demo:locale',
  location: 'chat-demo:location',
  themePreference: 'chat-demo:theme-preference',
  chatFontSize: 'chat-demo:chat-font-size',
  ttsVoice: 'chat-demo:tts-voice',
  thinking: 'chat-demo:thinking',
  search: 'chat-demo:search',
  siderCollapsed: 'chat-demo:sider-collapsed',
} as const

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, value)
    }
  } catch {
    // 存储不可用时只在内存中生效
  }
}

/** 位置选择模式跟随浏览器语言，与应用内选择的界面语言无关。 */
export const isChineseBrowser = (): boolean =>
  (typeof navigator === 'undefined' ? 'zh' : navigator.language).toLowerCase().startsWith('zh')

const initialLocale = (): Locale => {
  const saved = read(KEYS.locale)
  if (saved === 'zh-CN' || saved === 'en-US') {
    return saved
  }
  return isChineseBrowser() ? 'zh-CN' : 'en-US'
}

const initialLocation = (): UserLocation | null => {
  try {
    const location = normalizeLocation(JSON.parse(read(KEYS.location) ?? 'null'))
    if (!location) {
      return null
    }
    return isChineseBrowser()
      ? location.region === 'CN' && location.province
        ? location
        : null
      : { region: location.region }
  } catch {
    return null
  }
}

/** 未保存过时跟随系统 */
const initialThemePreference = (): ThemePreference => {
  const saved = read(KEYS.themePreference)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

const normalizeChatFontSize = (saved: string | null): ChatFontSize =>
  saved === 'small' || saved === 'large' ? saved : 'standard'

/** 未保存过时使用服务端默认音色 stella（海星） */
const initialTtsVoice = (): TtsVoice => (read(KEYS.ttsVoice) === 'tide' ? 'tide' : 'stella')

export const useSettings = create<Settings>(() => ({
  apiKey: isNativeAndroid() ? null : read(KEYS.apiKey),
  locale: initialLocale(),
  location: initialLocation(),
  themePreference: initialThemePreference(),
  chatFontSize: normalizeChatFontSize(read(KEYS.chatFontSize)),
  ttsVoice: initialTtsVoice(),
  thinking: read(KEYS.thinking) === 'true',
  search: read(KEYS.search) === 'true',
  siderCollapsed: read(KEYS.siderCollapsed) === 'true',
}))

export const setLocale = (locale: Locale) => {
  write(KEYS.locale, locale)
  useSettings.setState({ locale })
}

export const setLocation = (value: UserLocation | null) => {
  const location = normalizeLocation(value)
  write(KEYS.location, location ? JSON.stringify(location) : null)
  useSettings.setState({ location })
}

export const setThemePreference = (themePreference: ThemePreference) => {
  write(KEYS.themePreference, themePreference)
  useSettings.setState({ themePreference })
}

let chatFontSizeWrites: Promise<void> = Promise.resolve()

export const setChatFontSize = (chatFontSize: ChatFontSize): Promise<void> => {
  const task = chatFontSizeWrites
    .catch(() => {})
    .then(async () => {
      if (isNativeAndroid()) {
        await nativeChatPreferences.writeFontSize(chatFontSize)
      } else {
        write(KEYS.chatFontSize, chatFontSize)
      }
      useSettings.setState({ chatFontSize })
    })
  chatFontSizeWrites = task
  return task
}

export const setTtsVoice = (ttsVoice: TtsVoice) => {
  write(KEYS.ttsVoice, ttsVoice)
  useSettings.setState({ ttsVoice })
}

let initialization: Promise<void> | undefined

/** 启动时完成原生 Key 读取后再显示界面，避免误弹首次设置。 */
export const initializeSettings = (): Promise<void> => {
  initialization ??= (async () => {
    if (isNativeAndroid()) {
      const apiKey = migrateApiKey(nativeKeyStore, {
        getItem: (key) => localStorage.getItem(key),
        removeItem: (key) => localStorage.removeItem(key),
      }).then((value) => useSettings.setState({ apiKey: value }))
      const chatFontSize = nativeChatPreferences
        .readFontSize()
        .then((value) => {
          if (value !== null) {
            useSettings.setState({ chatFontSize: normalizeChatFontSize(value) })
          }
        })
        .catch(() => {
          // 保留兼容旧设置的字号，原生字号读取失败不影响启动。
        })
      await Promise.all([apiKey, chatFontSize])
    }
  })()
  return initialization
}

let keyWrites: Promise<void> = Promise.resolve()

export const setApiKey = (value: string | null): Promise<void> => {
  const apiKey = value?.trim() || null
  const task = keyWrites
    .catch(() => {})
    .then(async () => {
      if (isNativeAndroid()) {
        await nativeKeyStore.write(apiKey)
        localStorage.removeItem(KEYS.apiKey)
      } else {
        write(KEYS.apiKey, apiKey)
      }
      // 持久化失败时不显示“已保存”，也不回退成明文存储。
      useSettings.setState({ apiKey })
    })
  keyWrites = task
  return task
}

export const setThinking = (thinking: boolean) => {
  write(KEYS.thinking, String(thinking))
  useSettings.setState({ thinking })
}

export const setSearch = (search: boolean) => {
  write(KEYS.search, String(search))
  useSettings.setState({ search })
}

export const setSiderCollapsed = (siderCollapsed: boolean) => {
  write(KEYS.siderCollapsed, String(siderCollapsed))
  useSettings.setState({ siderCollapsed })
}

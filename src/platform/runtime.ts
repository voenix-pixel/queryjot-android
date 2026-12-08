import { Capacitor, registerPlugin } from '@capacitor/core'

export const isNativeAndroid = () => Capacitor.getPlatform() === 'android'

interface SecureKeyPlugin {
  getKey(): Promise<{ value: string | null }>
  setKey(options: { value: string | null }): Promise<void>
}

const plugin = registerPlugin<SecureKeyPlugin>('FlashKeyStore')

export const nativeKeyStore = {
  read: async (): Promise<string | null> => (await plugin.getKey()).value ?? null,
  write: async (value: string | null): Promise<void> => plugin.setKey({ value }),
}

interface ChatPreferencesPlugin {
  getFontSize(): Promise<{ value?: string | null }>
  setFontSize(options: { value: string }): Promise<void>
}

const chatPreferences = registerPlugin<ChatPreferencesPlugin>('ChatPreferences')

export const nativeChatPreferences = {
  readFontSize: async () => (await chatPreferences.getFontSize()).value ?? null,
  writeFontSize: (value: string) => chatPreferences.setFontSize({ value }),
}

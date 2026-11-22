export const API_KEY_STORAGE_KEY = 'chat-demo:api-key'

export interface SecureKeyStore {
  read(): Promise<string | null>
  write(value: string | null): Promise<void>
}

type LegacyKeyStorage = Pick<Storage, 'getItem' | 'removeItem'>

/** 原生存储优先；旧明文 Key 只有在原生持久化成功后才删除。 */
export const migrateApiKey = async (
  secure: SecureKeyStore,
  legacy: LegacyKeyStorage
): Promise<string | null> => {
  const stored = await secure.read()
  if (stored !== null) {
    legacy.removeItem(API_KEY_STORAGE_KEY)
    return stored
  }
  const oldKey = legacy.getItem(API_KEY_STORAGE_KEY)
  if (oldKey) {
    await secure.write(oldKey)
  }
  legacy.removeItem(API_KEY_STORAGE_KEY)
  return oldKey || null
}

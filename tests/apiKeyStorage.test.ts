import assert from 'node:assert/strict'
import { test } from 'node:test'
import { API_KEY_STORAGE_KEY, migrateApiKey } from '../src/platform/apiKeyStorage.js'

const legacyStorage = (initial: string | null) => {
  const values = new Map<string, string>()
  if (initial !== null) {
    values.set(API_KEY_STORAGE_KEY, initial)
  }
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

test('迁移在原生写入真正完成后才删除旧 Key', async () => {
  const legacy = legacyStorage('legacy-test-key')
  let complete!: () => void
  let started!: () => void
  const writing = new Promise<void>((resolve) => {
    complete = resolve
  })
  const began = new Promise<void>((resolve) => {
    started = resolve
  })
  let saved: string | null = null
  const task = migrateApiKey(
    {
      read: async () => null,
      write: async (value) => {
        started()
        await writing
        saved = value
      },
    },
    legacy
  )
  await began
  assert.equal(legacy.getItem(API_KEY_STORAGE_KEY), 'legacy-test-key')
  complete()
  assert.equal(await task, 'legacy-test-key')
  assert.equal(saved, 'legacy-test-key')
  assert.equal(legacy.getItem(API_KEY_STORAGE_KEY), null)
})

test('原生存储已有 Key 时优先使用，并清理旧明文副本', async () => {
  const legacy = legacyStorage('outdated-test-key')
  const key = await migrateApiKey(
    {
      read: async () => 'native-test-key',
      write: async () => {
        assert.fail('不能用旧值覆盖原生 Key')
      },
    },
    legacy
  )
  assert.equal(key, 'native-test-key')
  assert.equal(legacy.getItem(API_KEY_STORAGE_KEY), null)
})

test('原生写入失败时保留旧 Key 并报告失败', async () => {
  const legacy = legacyStorage('legacy-test-key')
  await assert.rejects(
    migrateApiKey(
      {
        read: async () => null,
        write: async () => {
          throw new Error('storage unavailable')
        },
      },
      legacy
    ),
    /storage unavailable/
  )
  assert.equal(legacy.getItem(API_KEY_STORAGE_KEY), 'legacy-test-key')
})

test('原生读取失败时不把旧明文当作已成功加载的 Key', async () => {
  const legacy = legacyStorage('legacy-test-key')
  await assert.rejects(
    migrateApiKey(
      {
        read: async () => {
          throw new Error('keystore unavailable')
        },
        write: async () => {
          assert.fail('读取失败不应覆盖原生存储')
        },
      },
      legacy
    ),
    /keystore unavailable/
  )
  assert.equal(legacy.getItem(API_KEY_STORAGE_KEY), 'legacy-test-key')
})

test('首次安装没有 Key 时正常返回空值', async () => {
  assert.equal(
    await migrateApiKey(
      {
        read: async () => null,
        write: async () => {
          assert.fail('没有旧 Key 时不写入')
        },
      },
      legacyStorage(null)
    ),
    null
  )
})

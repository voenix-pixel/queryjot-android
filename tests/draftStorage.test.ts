import assert from 'node:assert/strict'
import test from 'node:test'
import { createDraftStorage } from '../src/services/chat/draftStorage.js'

const testStorage = () => {
  const entries = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return entries.size
    },
    key: (index) => [...entries.keys()][index] ?? null,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value)
    },
    removeItem: (key) => {
      entries.delete(key)
    },
    clear: () => entries.clear(),
  }
  return storage
}

test('重开时恢复分会话的文字和引用，也保留新对话的独立草稿', () => {
  const local = testStorage()
  const drafts = createDraftStorage(local)
  const math = drafts.save('math', { text: ' 等于几？\n', quote: '第三行' })
  const home = drafts.save(null, { text: '新问题', quote: '' })
  local.setItem('chat-demo:draft:v1:session:broken', '{broken')

  assert.deepEqual(
    createDraftStorage(local).load(),
    new Map([
      ['math', { text: ' 等于几？\n', quote: '第三行', revision: math }],
      [null, { text: '新问题', quote: '', revision: home }],
    ])
  )
})

test('消息保存完成时只移除已提交的草稿，新编辑的同文草稿仍在', () => {
  const local = testStorage()
  const drafts = createDraftStorage(local)
  const content = { text: '问题', quote: '上下文' }
  const sent = drafts.save('math', content)
  const next = drafts.save('math', content)
  assert.ok(sent && next && sent !== next)

  drafts.remove('math', sent)
  assert.equal(drafts.load().get('math')?.revision, next)
  drafts.remove('math', next)
  assert.equal(drafts.load().has('math'), false)
})

test('删除草稿会删掉对应记录，全部清理只影响草稿数据', () => {
  const local = testStorage()
  const drafts = createDraftStorage(local)
  const content = { text: '问题', quote: '' }
  local.setItem('other-setting', 'keep')
  drafts.save('a', content)
  drafts.save('b', content)
  drafts.save(null, content)
  drafts.save('a', { text: '', quote: '' })
  assert.equal(drafts.load().has('a'), false)
  drafts.clear()
  assert.equal(drafts.load().size, 0)
  assert.equal(local.getItem('other-setting'), 'keep')
})

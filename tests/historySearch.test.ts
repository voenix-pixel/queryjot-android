import assert from 'node:assert/strict'
import test from 'node:test'
import { findHistoryHit, searchHistory } from '../src/services/chat/search.js'
import { toSessionSummary, type Session } from '../src/services/chat/types.js'

const session = (id = 'chat-1'): Session => ({
  id,
  title: '学习笔记',
  createdAt: 1,
  updatedAt: 1,
  messages: [
    {
      id: 'question',
      role: 'user',
      content: '请总结合同文档',
      files: [
        {
          id: 'file',
          serverId: null,
          name: '资料.PDF',
          size: 1,
          mimeType: 'application/pdf',
          isImage: false,
        },
      ],
      createdAt: 1,
    },
    {
      id: 'answer',
      role: 'assistant',
      model: 'deepseek-flash',
      prefix: true,
      status: 'done',
      createdAt: 2,
      blocks: [{ type: 'text', text: '正文中的答案：Capacitor 可以保存本地历史。' }],
    },
  ],
})

test('全文搜索能找到标题之外的提问、回答和文件名', () => {
  assert.equal(findHistoryHit(session(), '合同')?.messageId, 'question')
  assert.equal(findHistoryHit(session(), '本地历史')?.messageId, 'answer')
  assert.equal(findHistoryHit(session(), 'pdf')?.messageId, 'question')
  assert.equal(findHistoryHit(session(), '不存在'), null)
})

test('忽略大小写、全半角和连续空白，空查询不读取历史', async () => {
  assert.equal(findHistoryHit(session(), ' ＣＡＰＡＣＩＴＯＲ ')?.messageId, 'answer')
  let reads = 0
  assert.deepEqual(
    await searchHistory('  ', [toSessionSummary(session())], {}, async () => {
      reads += 1
      return session()
    }),
    []
  )
  assert.equal(reads, 0)
})

test('标题匹配不加载正文；未打开的会话从数据库读取，内存内容优先', async () => {
  let reads = 0
  const load = async () => {
    reads += 1
    return session()
  }
  const summaries = [toSessionSummary(session())]
  assert.equal((await searchHistory('学习', summaries, {}, load))[0].messageId, null)
  assert.equal(reads, 0)
  assert.equal((await searchHistory('本地历史', summaries, {}, load))[0].messageId, 'answer')
  assert.equal(reads, 1)
  const current = session()
  current.messages[0] = {
    ...current.messages[0],
    role: 'user',
    content: '尚未落盘的新提问',
    files: [],
  }
  assert.equal(
    (await searchHistory('尚未落盘', summaries, { [current.id]: current }, load))[0].messageId,
    'question'
  )
  assert.equal(reads, 1)
})

test('旧查询取消后不再继续读取下一批会话', async () => {
  const controller = new AbortController()
  let reads = 0
  const summaries = Array.from({ length: 20 }, (_, i) => toSessionSummary(session(`chat-${i}`)))
  await assert.rejects(
    searchHistory(
      '本地历史',
      summaries,
      {},
      async (id) => {
        reads += 1
        controller.abort()
        return session(id)
      },
      controller.signal
    ),
    { name: 'AbortError' }
  )
  assert.ok(reads <= 8)
})

test('只搜索当前选中的消息分支，不改变分支选择', () => {
  const current = session()
  current.rootMessageId = 'question'
  current.messages[0].selectedChildId = 'answer'
  current.messages.push({
    id: 'hidden-answer',
    parentId: 'question',
    role: 'assistant',
    model: 'deepseek-flash',
    prefix: true,
    status: 'done',
    createdAt: 3,
    blocks: [{ type: 'text', text: '另一个未选中版本里的关键词' }],
  })
  assert.equal(findHistoryHit(current, '未选中版本'), null)
  assert.equal(findHistoryHit(current, '本地历史')?.messageId, 'answer')
  assert.equal(current.messages[0].selectedChildId, 'answer')
})

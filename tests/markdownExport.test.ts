import assert from 'node:assert/strict'
import test from 'node:test'
import type { AssistantMessage, Session } from '../src/services/chat/types.js'

Object.assign(globalThis, { __API_ORIGIN__: 'http://127.0.0.1' })
const { toSessionMarkdown } = await import('../src/services/chat/markdownExport.js')
const { en } = await import('../src/i18n/en.js')
const { zh } = await import('../src/i18n/zh.js')
const english = (key: keyof typeof en) => en[key]
const chinese = (key: keyof typeof zh) => zh[key]

const chat: Session = {
  id: 'markdown',
  title: '函数[笔记]/第一章',
  createdAt: 1,
  updatedAt: 2,
  messages: [
    {
      id: 'question',
      role: 'user',
      content: '> 上一段\n\n请给出例子。',
      createdAt: 1,
      files: [
        {
          id: 'photo',
          name: '题目[1].jpg',
          isImage: true,
          mimeType: 'image/jpeg',
          size: 1,
          serverId: 'remote-file-id',
        },
      ],
    },
  ],
}

const reply: AssistantMessage = {
  id: 'answer',
  role: 'assistant',
  createdAt: 2,
  model: 'deepseek-flash',
  prefix: false,
  status: 'done',
  blocks: [
    { type: 'thinking', thinking: '思考草稿' },
    { type: 'text', text: '    保留缩进\n\n$$x^2$$\n\n' },
    { type: 'text', text: '```js\nconst x = 2\n```' },
  ],
}

test('导出所选分支，保留原始 Markdown、引用与附件名称', () => {
  const { name, content } = toSessionMarkdown(
    {
      ...chat,
      rootMessageId: 'question',
      messages: [
        { ...chat.messages[0], parentId: null, selectedChildId: 'answer' },
        { ...reply, parentId: 'question' },
        {
          ...reply,
          id: 'another-version',
          parentId: 'question',
          blocks: [{ type: 'text', text: '另一个回答版本' }],
        },
      ],
    },
    chinese
  )
  assert.equal(name, 'QueryJot - 函数[笔记]_第一章.md')
  assert.equal(
    content,
    '# 函数\\[笔记\\]/第一章\n\n## 提问\n\n附件\n\n- 题目\\[1\\].jpg\n\n' +
      '> 上一段\n\n请给出例子。\n\n## 回答\n\n    保留缩进\n\n$$x^2$$\n\n```js\nconst x = 2\n```\n'
  )
})

test('旧线性会话可导出，中断保留已收到的正文，无正文时导出占位', () => {
  const { content } = toSessionMarkdown(
    {
      ...chat,
      title: '',
      messages: [
        ...chat.messages,
        { ...reply, status: 'error', blocks: [{ type: 'text', text: '收到一半' }] },
        { ...reply, id: 'pending', status: 'pending', blocks: [] },
      ],
    },
    english
  )
  assert.match(content, /^# New chat\n\n## Question/)
  assert.match(content, /## Answer\n\n\*Incomplete answer\*\n\n收到一半/)
  assert.match(content, /## Answer\n\n\*No answer text\*\n$/)
})

test('文件名以安全长度保留 Unicode 字符，空会话仍可导出标题', () => {
  const title = '📐'.repeat(100)
  const { name, content } = toSessionMarkdown({ ...chat, title, messages: [] }, chinese)
  assert.equal(name, `QueryJot - ${'📐'.repeat(60)}.md`)
  assert.ok(Buffer.byteLength(name, 'utf8') <= 255)
  assert.equal(content, `# ${title}\n`)
})

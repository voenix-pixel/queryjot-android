import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildReplyView } from '../src/services/chat/view.js'
import type { AssistantMessage } from '../src/services/chat/types.js'

Object.assign(globalThis, { __API_ORIGIN__: 'http://127.0.0.1' })
const { getFileViewType } = await import('../src/services/attachments.js')

test('attachment previews use only the final extension of supported files', () => {
  assert.equal(getFileViewType('diagram.SvG'), 'image/svg+xml')
  assert.equal(getFileViewType('exam.PDF'), 'application/pdf')
  assert.equal(getFileViewType('diagram.png.html'), '')
  assert.equal(getFileViewType('diagram.png.constructor'), '')
})

test('reply citations register web URLs and omit local file URLs', () => {
  const answer = 'Sample answer'
  const webUrl = 'https://example.org/reference'
  const reply: AssistantMessage = {
    id: 'reply',
    role: 'assistant',
    createdAt: 0,
    model: null,
    prefix: false,
    status: 'done',
    blocks: [
      {
        type: 'text',
        text: answer,
        citations: [webUrl, 'file:///example.txt'].map((url) => ({
          type: 'web_search_result_location',
          url,
          title: null,
          cited_text: answer,
          encrypted_index: '',
        })),
      },
    ],
  }

  const view = buildReplyView(reply, false)
  assert.deepEqual(view.sources.map((source) => source.url), [webUrl])
  assert.equal(view.answer?.markdown, `${answer}[citation:1]`)
})

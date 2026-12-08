import assert from 'node:assert/strict'
import test from 'node:test'
// The production bundler injects this constant when loading the upload client.
Object.assign(globalThis, { __API_ORIGIN__: 'http://127.0.0.1' })
const {
  clearAllDrafts,
  clearSentDraft,
  getDraft,
  prepareDraftMessage,
  setDraftQuote,
  setDraftText,
} = await import('../src/services/chat/drafts.js')

test.afterEach(clearAllDrafts)

test('选段引用保留提问原文，并在发送时引用每一行', () => {
  setDraftText('math', '这里为什么变号？')
  setDraftQuote('math', '  第一步\r\n\r\n第二步  ')

  const draft = getDraft('math')
  assert.equal(draft.text, '这里为什么变号？')
  assert.deepEqual(prepareDraftMessage(draft, {}), {
    text: '> 第一步\n> \n> 第二步\n\n这里为什么变号？',
    files: [],
  })
})

test('仅有引用不能发送，移除引用不会清除提问', () => {
  setDraftQuote('math', '被引用的文字')
  assert.equal(prepareDraftMessage(getDraft('math'), {}), null)

  setDraftText('math', '继续解释')
  setDraftQuote('math', '')
  assert.deepEqual(prepareDraftMessage(getDraft('math'), {}), {
    text: '继续解释',
    files: [],
  })
})

test('发送后清除本会话的引用，其他会话的草稿独立保留', () => {
  setDraftQuote('math', '矩阵推导')
  setDraftQuote('physics', '能量守恒')
  setDraftQuote('math', '矩阵的行变换')

  assert.equal(getDraft('math').quote, '矩阵的行变换')
  clearSentDraft('math')
  assert.equal(getDraft('math').quote, '')
  assert.equal(getDraft('physics').quote, '能量守恒')
  assert.equal(getDraft(null).quote, '')
})

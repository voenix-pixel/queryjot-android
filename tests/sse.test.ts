import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SseReadError, readServerSentEvents } from '../src/services/api/sse.js'

test('逐字节传输仍能还原中文、emoji、多行 data 与 CRLF', async () => {
  const bytes = new TextEncoder().encode(
    '\uFEFF: keep-alive\r\nid: 42\r\nevent: delta\r\ndata: 中文😀\r\ndata: 第二行\r\n\r\n'
  )
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of bytes) {
        controller.enqueue(Uint8Array.of(byte))
      }
      controller.close()
    },
  })
  const events = []
  for await (const event of readServerSentEvents(stream)) {
    events.push(event)
  }
  assert.deepEqual(events, [{ event: 'delta', data: '中文😀\n第二行', lastEventId: '42' }])
  assert.equal(stream.locked, false)
})

test('没有空行终止的残缺事件不作为完整回答派发', async () => {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: incomplete\n'))
      controller.close()
    },
  })
  const events = []
  for await (const event of readServerSentEvents(stream)) {
    events.push(event)
  }
  assert.deepEqual(events, [])
})

test('在开始读取前已停止，不会永久等待响应数据', { timeout: 2000 }, async () => {
  const controller = new AbortController()
  controller.abort()
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true
    },
  })
  await assert.rejects(readServerSentEvents(stream, controller.signal).next(), {
    name: 'AbortError',
  })
  assert.equal(cancelled, true)
  assert.equal(stream.locked, false)
})

test('等待下一段数据时停止，立即释放连接和读取锁', { timeout: 2000 }, async () => {
  const controller = new AbortController()
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true
    },
  })
  const next = readServerSentEvents(stream, controller.signal).next()
  controller.abort()
  await assert.rejects(next, { name: 'AbortError' })
  assert.equal(cancelled, true)
  assert.equal(stream.locked, false)
})

test('调用方提前结束消费时取消底层流', async () => {
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: first\n\n'))
    },
    cancel() {
      cancelled = true
    },
  })
  for await (const event of readServerSentEvents(stream)) {
    assert.equal(event.data, 'first')
    break
  }
  assert.equal(cancelled, true)
  assert.equal(stream.locked, false)
})

test('连接断开时，完整事件先交给调用方，再报告读取中断', async () => {
  const networkError = new TypeError('mock disconnected stream')
  let first = true
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (first) {
        first = false
        controller.enqueue(new TextEncoder().encode('data: 已收到的内容\n\n'))
      } else {
        controller.error(networkError)
      }
    },
  })
  const events = readServerSentEvents(stream)
  const event = await events.next()
  assert.equal(event.done, false)
  assert.equal(event.value?.data, '已收到的内容')
  await assert.rejects(
    events.next(),
    (error) => error instanceof SseReadError && error.cause === networkError
  )
  assert.equal(stream.locked, false)
})

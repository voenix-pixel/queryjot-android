import assert from 'node:assert/strict'
import test from 'node:test'
import { TextReveal } from '../src/components/markdown/textReveal.js'

const run = (reveal: TextReveal, start: number, end: number) => {
  for (let time = start; time <= end; time += 40) {
    reveal.advance(time)
  }
}

test('新回答逐步显示，服务端结束后仍均匀显示剩余正文', () => {
  const text = '这是用于验证较慢出字速度的一段中文回答。'.repeat(3)
  const reveal = new TextReveal('', true)
  reveal.update(text, true)
  run(reveal, 0, 400)
  assert.ok(reveal.visible.length > 0 && reveal.visible.length < text.length)
  reveal.update(text, false)
  assert.notEqual(reveal.visible, text)
  run(reveal, 440, 4000)
  assert.equal(reveal.visible, text)
  assert.equal(reveal.pending, false)
})

test('频繁网络增量不重置计时，显示不会一直等待网络结束', () => {
  const reveal = new TextReveal('', true)
  for (let time = 0; time <= 500; time += 10) {
    reveal.update('字'.repeat(time / 10 + 1), true)
    reveal.advance(time)
  }
  assert.ok(reveal.visible.length >= 15)
  assert.ok(reveal.visible.length < 51)
})

test('间隔到达的小批正文分散显示，不会过早清空缓冲再停顿', () => {
  const reveal = new TextReveal('', true)
  const changes: number[] = []
  let text = ''
  for (let time = 0; time < 2560; time += 16) {
    if (time % 320 === 0) {
      text += '这是模拟出字测试'
      reveal.update(text, true)
    }
    const previous = reveal.visible
    reveal.advance(time)
    if (reveal.visible !== previous) {
      changes.push(time)
    }
  }
  assert.ok(changes[0] <= 80)
  assert.ok(changes.slice(1).every((time, index) => time - changes[index] <= 100))
  reveal.update(text, false)
  run(reveal, 2560, 3400)
  assert.equal(reveal.visible, text)
})

test('历史立即显示，续写只平滑显示新增内容', () => {
  const reveal = new TextReveal('已有回答', false)
  assert.equal(reveal.visible, '已有回答')
  reveal.update('已有回答', true)
  reveal.update('已有回答' + '新增内容'.repeat(10), true)
  run(reveal, 0, 200)
  assert.ok(reveal.visible.startsWith('已有回答'))
  assert.ok(reveal.pending)
})

test('停止、错误、后台或减少动画模式可以立即显示完整已收到内容', () => {
  const reveal = new TextReveal('', true)
  reveal.update('已收到但尚未显示的回答', true)
  reveal.update('已收到但尚未显示的回答', false, true)
  assert.equal(reveal.visible, '已收到但尚未显示的回答')
  assert.equal(reveal.pending, false)
})

test('emoji 组合、肤色和组合字符不会被拆开显示', () => {
  const graphemes = ['你', '👩🏽‍💻', 'e\u0301', '🇨🇳', '好']
  const text = graphemes.join('')
  const prefixes = new Set([
    '',
    ...graphemes.map((_, index) => graphemes.slice(0, index + 1).join('')),
  ])
  const reveal = new TextReveal(text, true)
  for (let time = 0; time < 500; time += 16) {
    reveal.advance(time)
    assert.ok(prefixes.has(reveal.visible))
  }
  assert.equal(reveal.visible, text)
})

test('长时间卡帧后不会一次倾倒积压内容，文本替换不残留旧回答', () => {
  const reveal = new TextReveal('旧'.repeat(1000), true)
  reveal.advance(0)
  reveal.advance(10_000)
  assert.ok(reveal.visible.length > 0 && reveal.visible.length <= 6)
  reveal.update('新的回答', false)
  assert.equal(reveal.visible, '新的回答')
})

test('引用角标一次显示，避免短暂露出内部 citation 标记', () => {
  const reveal = new TextReveal('依据[citation:1]得出结论', true)
  for (let time = 0; time <= 1000; time += 16) {
    reveal.advance(time)
    assert.ok(!/\[citation(?::\d*)?$/u.test(reveal.visible))
    assert.notEqual(reveal.visible.at(-1), '[')
  }
  assert.equal(reveal.visible, '依据[citation:1]得出结论')
})

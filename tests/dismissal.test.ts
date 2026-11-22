import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dismissTopLayer,
  hasOpenDismissLayer,
  registerDismissLayer,
} from '../src/platform/dismissal.js'

test('设置弹窗上的下拉框先关闭，下一次返回才关闭弹窗', () => {
  const calls: string[] = []
  const modal = registerDismissLayer(() => calls.push('modal'))
  const select = registerDismissLayer(() => calls.push('select'))
  try {
    assert.equal(modal.isTop(), false)
    assert.equal(dismissTopLayer(), true)
    assert.deepEqual(calls, ['select'])
    select.remove()
    assert.equal(modal.isTop(), true)
    dismissTopLayer()
    assert.deepEqual(calls, ['select', 'modal'])
  } finally {
    select.remove()
    modal.remove()
  }
  assert.equal(hasOpenDismissLayer(), false)
})

test('关闭下层浮层及重复卸载不影响仍打开的最上层', () => {
  const lower = registerDismissLayer(() => assert.fail('已经卸载的浮层不应收到返回事件'))
  let closed = false
  const top = registerDismissLayer(() => {
    closed = true
  })
  lower.remove()
  lower.remove()
  try {
    dismissTopLayer()
    assert.equal(closed, true)
  } finally {
    top.remove()
  }
  assert.equal(dismissTopLayer(), false)
})

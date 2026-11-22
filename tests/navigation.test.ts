import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classifyNavigation, resolveBackAction } from '../src/platform/navigation.js'

const page = 'https://localhost/'

test('引用和设置中的外部网页交给浏览器', () => {
  assert.deepEqual(classifyNavigation('https://api-docs.deepseek.com/zh-cn/', page), {
    kind: 'external',
    url: 'https://api-docs.deepseek.com/zh-cn/',
  })
  assert.equal(classifyNavigation('https://localhost.example.org/', page).kind, 'external')
})

test('允许当前页锚点，阻止替换原生容器中的本地页面', () => {
  assert.equal(classifyNavigation('#section', page).kind, 'internal')
  assert.equal(classifyNavigation('/other.html', page).kind, 'blocked')
  assert.equal(classifyNavigation('/?new-page=1', page).kind, 'blocked')
})

test('回答中的特殊协议不会交给原生桥打开', () => {
  for (const href of [
    'javascript:alert(1)',
    'file:///data/local',
    'content://private/file',
    'data:text/html,test',
    'intent://settings',
  ]) {
    assert.equal(classifyNavigation(href, page).kind, 'blocked', href)
  }
})

const idle = {
  modalOpen: false,
  searchOpen: false,
  drawerOpen: false,
  editableFocused: false,
  conversationOpen: false,
  historyBusy: false,
}

test('导入确认位于搜索和会话之上时，返回键只处理最上层弹窗', () => {
  assert.equal(
    resolveBackAction({
      ...idle,
      modalOpen: true,
      searchOpen: true,
      conversationOpen: true,
      historyBusy: true,
    }),
    'modal'
  )
})

test('关闭搜索与侧栏后才能回欢迎页，欢迎页返回将应用移到后台', () => {
  assert.equal(
    resolveBackAction({ ...idle, searchOpen: true, drawerOpen: true, conversationOpen: true }),
    'search'
  )
  assert.equal(resolveBackAction({ ...idle, drawerOpen: true, conversationOpen: true }), 'drawer')
  assert.equal(
    resolveBackAction({ ...idle, editableFocused: true, conversationOpen: true }),
    'keyboard'
  )
  assert.equal(resolveBackAction({ ...idle, conversationOpen: true }), 'home')
  assert.equal(resolveBackAction(idle), 'minimize')
})

test('历史替换事务执行时不切换会话', () => {
  assert.equal(resolveBackAction({ ...idle, conversationOpen: true, historyBusy: true }), 'wait')
})

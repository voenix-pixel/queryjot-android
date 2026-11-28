import assert from 'node:assert/strict'
import test from 'node:test'
import { toMdAst } from '../src/services/markdown/parse.js'

const options = { sources: undefined, disableLink: false }

test('块公式在换行后的第一个缩进空格处暂停，仍可解析为公式', () => {
  const ast = toMdAst('\\[\n ', options)
  assert.equal(ast.children[0]?.type, 'math')
})

test('带缩进的定积分逐字解析，完成后保留公式和后续正文', () => {
  const formula = String.raw`\int_0^1 x^2\,dx=\frac13`
  const answer = ['用微积分基本定理：', '', '\\[', ' ' + formula, '\\]', '', '计算完成。'].join(
    '\n'
  )
  for (let end = 1; end < answer.length; end++) {
    const prefix = answer.slice(0, end)
    const ast = toMdAst(prefix, options)
    if (prefix.includes('\\[\n')) {
      assert.equal(ast.children[1]?.type, 'math', JSON.stringify(prefix))
    }
  }
  const { children } = toMdAst(answer, options)
  assert.deepEqual(
    children.map((node) => node.type),
    ['paragraph', 'math', 'paragraph']
  )
  assert.equal(children[1]?.type === 'math' && children[1].value, ' ' + formula)
  const end = children[2]
  assert.equal(
    end?.type === 'paragraph' && end.children[0]?.type === 'text' && end.children[0].value,
    '计算完成。'
  )
})

test('公式中的普通右方括号不提前结束公式块', () => {
  const { children } = toMdAst('\\[\n [x]\n a]\n\\]', options)
  assert.equal(children.length, 1)
  assert.equal(children[0]?.type === 'math' && children[0].value, ' [x]\n a]')
})

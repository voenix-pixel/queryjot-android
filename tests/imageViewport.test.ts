import assert from 'node:assert/strict'
import test from 'node:test'
import {
  constrainImageViewport,
  initialImageViewport,
  swipeImageDirection,
  zoomImageAt,
} from '../src/components/messages/imageViewport.js'

test('双指移动时，放大围绕手势中心并跟随双指一起平移', () => {
  assert.deepEqual(zoomImageAt(initialImageViewport, 2, { x: 40, y: -25 }, { x: 60, y: -20 }), {
    scale: 2,
    x: -20,
    y: 30,
  })
})

test('缩放有上下限，超出可移动范围的平移被收回到图像边缘', () => {
  const center = { x: 0, y: 0 }
  assert.equal(zoomImageAt(initialImageViewport, 100, center).scale, 6)
  assert.equal(zoomImageAt(initialImageViewport, 0.5, center).scale, 1)
  assert.deepEqual(
    constrainImageViewport(
      { scale: 3, x: 900, y: -200 },
      { width: 300, height: 360 },
      { width: 280, height: 200 }
    ),
    { scale: 3, x: 270, y: -120 }
  )
  assert.deepEqual(
    constrainImageViewport(
      { scale: 1, x: 200, y: 200 },
      { width: 300, height: 360 },
      { width: 280, height: 200 }
    ),
    initialImageViewport
  )
})

test('足够长的水平滑动才切图，向左下一张，向右上一张', () => {
  assert.equal(swipeImageDirection(-80, 10), 1)
  assert.equal(swipeImageDirection(80, -10), -1)
  assert.equal(swipeImageDirection(20, 0), 0)
  assert.equal(swipeImageDirection(-75, -80), 0)
})

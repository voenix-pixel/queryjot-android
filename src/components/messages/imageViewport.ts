export type Point = { x: number; y: number }
type Size = { width: number; height: number }
export type ImageViewport = Point & { scale: number }

export const initialImageViewport: ImageViewport = { scale: 1, x: 0, y: 0 }
export const maxImageScale = 6

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const constrainImageViewport = (
  view: ImageViewport,
  viewport: Size,
  image: Size
): ImageViewport => {
  const limitX = Math.max(0, (image.width * view.scale - viewport.width) / 2)
  const limitY = Math.max(0, (image.height * view.scale - viewport.height) / 2)
  return {
    scale: view.scale,
    x: clamp(view.x, -limitX, limitX),
    y: clamp(view.y, -limitY, limitY),
  }
}

/** 以视口中心为原点，让双指之间的图片位置跟随手势移动。 */
export const zoomImageAt = (
  view: ImageViewport,
  scale: number,
  from: Point,
  to = from
): ImageViewport => {
  const boundedScale = clamp(scale, 1, maxImageScale)
  const factor = boundedScale / view.scale
  return {
    scale: boundedScale,
    x: to.x + (view.x - from.x) * factor,
    y: to.y + (view.y - from.y) * factor,
  }
}

export const swipeImageDirection = (deltaX: number, deltaY: number): -1 | 0 | 1 => {
  if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY)) {
    return 0
  }
  return deltaX < 0 ? 1 : -1
}

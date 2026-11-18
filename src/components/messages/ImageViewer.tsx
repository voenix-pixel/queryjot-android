import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslate } from '../../i18n/index.js'
import { registerDismissLayer } from '../../platform/dismissal.js'
import type { FileAttachment } from '../../services/chat/types.js'
import { IconButton } from '../base/IconButton.js'
import { IconChevronRightOutline14, IconCloseOutline16 } from '../base/icons.js'
import { useFileView } from '../files/useFileView.js'
import {
  constrainImageViewport,
  initialImageViewport,
  maxImageScale,
  swipeImageDirection,
  zoomImageAt,
  type ImageViewport,
  type Point,
} from './imageViewport.js'
import styles from './ImageViewer.module.css'

const viewportCenter = { x: 0, y: 0 }
type StagePointer = PointerEvent<HTMLDivElement>

export const ImageViewer = ({
  files,
  initialId,
  onClose,
}: {
  files: FileAttachment[]
  initialId: string
  onClose: () => void
}) => {
  const t = useTranslate()
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      files.findIndex((file) => file.id === initialId)
    )
  )
  const file = files[index]
  const { url } = useFileView(file?.id ?? null, file?.name ?? '')
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const ready = Boolean(url && url === loadedUrl)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const swipeStart = useRef<Point | null>(null)
  const viewport = useRef(initialImageViewport)
  const [view, setView] = useState(initialImageViewport)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    dialog.showModal()
    const layer = registerDismissLayer(onClose)
    return () => {
      layer.remove()
      dialog.close()
    }
  }, [onClose])

  const applyView = useCallback((next: ImageViewport) => {
    const stage = stageRef.current
    const image = imageRef.current
    if (stage && image?.naturalWidth) {
      const width = stage.clientWidth
      const height = stage.clientHeight
      const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight)
      next = constrainImageViewport(
        next,
        { width, height },
        {
          width: image.naturalWidth * fit,
          height: image.naturalHeight * fit,
        }
      )
    }
    const current = viewport.current
    if (next.scale !== current.scale || next.x !== current.x || next.y !== current.y) {
      viewport.current = next
      setView(next)
    }
  }, [])

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) {
      return
    }
    const observer = new ResizeObserver(() => applyView(viewport.current))
    observer.observe(stage)
    return () => observer.disconnect()
  }, [applyView])

  const step = (direction: -1 | 1) => {
    const next = index + direction
    if (next < 0 || next >= files.length) {
      return
    }
    pointers.current.clear()
    swipeStart.current = null
    applyView(initialImageViewport)
    // 翻到第一张或最后一张后，焦点留在预览内。
    stageRef.current?.focus({ preventScroll: true })
    setIndex(next)
  }

  const onPointerDown = (event: StagePointer) => {
    if (event.button !== 0 || pointers.current.size >= 2) {
      return
    }
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, point)
    swipeStart.current = pointers.current.size === 1 && viewport.current.scale === 1 ? point : null
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: StagePointer) => {
    const points = pointers.current
    const before = points.get(event.pointerId)
    if (!before || !ready) {
      return
    }
    const [first, second] = points.values()
    const other = first === before ? second : first
    const after = { x: event.clientX, y: event.clientY }
    const dx = after.x - before.x
    const dy = after.y - before.y
    points.set(event.pointerId, after)
    const current = viewport.current

    if (other) {
      const distance = Math.hypot(before.x - other.x, before.y - other.y)
      if (distance < 1) {
        return
      }
      const rect = event.currentTarget.getBoundingClientRect()
      const center = {
        x: (before.x + other.x - rect.width) / 2 - rect.left,
        y: (before.y + other.y - rect.height) / 2 - rect.top,
      }
      const factor = Math.hypot(after.x - other.x, after.y - other.y) / distance
      applyView(
        zoomImageAt(current, current.scale * factor, center, {
          x: center.x + dx / 2,
          y: center.y + dy / 2,
        })
      )
    } else if (current.scale > 1) {
      applyView({ scale: current.scale, x: current.x + dx, y: current.y + dy })
    }
  }

  const finishPointer = (event: StagePointer) => {
    if (!pointers.current.delete(event.pointerId)) {
      return
    }
    const start = swipeStart.current
    swipeStart.current = null
    if (start && event.type === 'pointerup') {
      const direction = swipeImageDirection(event.clientX - start.x, event.clientY - start.y)
      if (direction) {
        step(direction)
      }
    }
  }

  if (!file) {
    return null
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={t('imagePreview')}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
    >
      <header className={styles.header}>
        <IconButton
          size="xl"
          className={styles.control}
          icon={<IconCloseOutline16 />}
          aria-label={t('close')}
          onClick={onClose}
        />
        <div className={styles.filename} title={file.name}>
          {file.name}
        </div>
        {files.length > 1 ? (
          <span className={styles.position} aria-live="polite">
            {index + 1} / {files.length}
          </span>
        ) : null}
      </header>

      <div
        ref={stageRef}
        className={styles.stage}
        data-zoomed={view.scale > 1}
        tabIndex={-1}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onLostPointerCapture={finishPointer}
      >
        {url && url !== failedUrl ? (
          <img
            ref={imageRef}
            src={url}
            alt={file.name}
            draggable={false}
            onLoad={() => setLoadedUrl(url)}
            onError={() => setFailedUrl(url)}
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          />
        ) : (
          <p role="status">{t(url === undefined ? 'imageLoading' : 'imageUnavailable')}</p>
        )}
      </div>

      <footer className={styles.toolbar}>
        {files.length > 1 ? (
          <IconButton
            size="xl"
            className={styles.control}
            icon={
              <span className={styles.previous}>
                <IconChevronRightOutline14 />
              </span>
            }
            aria-label={t('previousImage')}
            disabled={index === 0}
            onClick={() => step(-1)}
          />
        ) : null}
        <div className={styles.zoomControls}>
          <IconButton
            size="xl"
            className={styles.control}
            icon="−"
            aria-label={t('zoomImageOut')}
            disabled={!ready || view.scale === 1}
            onClick={() =>
              applyView(zoomImageAt(viewport.current, viewport.current.scale / 1.5, viewportCenter))
            }
          />
          <button
            type="button"
            className={styles.reset}
            aria-label={t('resetImageZoom')}
            disabled={!ready || view.scale === 1}
            onClick={() => applyView(initialImageViewport)}
          >
            {Math.round(view.scale * 100)}%
          </button>
          <IconButton
            size="xl"
            className={styles.control}
            icon="+"
            aria-label={t('zoomImageIn')}
            disabled={!ready || view.scale === maxImageScale}
            onClick={() =>
              applyView(zoomImageAt(viewport.current, viewport.current.scale * 1.5, viewportCenter))
            }
          />
        </div>
        {files.length > 1 ? (
          <IconButton
            size="xl"
            className={styles.control}
            icon={<IconChevronRightOutline14 />}
            aria-label={t('nextImage')}
            disabled={index === files.length - 1}
            onClick={() => step(1)}
          />
        ) : null}
      </footer>
    </dialog>,
    document.body
  )
}

/** Only controls presentation; the original reply and persisted text stay complete. */
const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null

export class TextReveal {
  private target: string
  private position: number
  private active: boolean
  private streaming: boolean
  private segments: Intl.Segments | null
  private lastFrame: number | null = null
  private credit = 0

  constructor(content: string, streaming: boolean) {
    this.target = content
    this.position = streaming ? 0 : content.length
    this.active = streaming
    this.streaming = streaming
    this.segments = segmenter?.segment(content) ?? null
  }

  get visible() {
    return this.target.slice(0, this.position)
  }

  get pending() {
    return this.position < this.target.length
  }

  update(content: string, streaming: boolean, immediate = false) {
    const previous = this.visible
    const wasPending = this.pending
    this.active ||= streaming
    this.streaming = streaming
    if (this.target !== content) {
      this.target = content
      this.segments = segmenter?.segment(content) ?? null
    }
    // History, cancellation, errors and edits must never replay or leave stale text.
    this.position =
      immediate || !this.active || !content.startsWith(previous) ? content.length : previous.length
    if (!wasPending || !this.pending) {
      this.lastFrame = null
      this.credit = 0
    }
    if (!this.pending) {
      this.active = streaming
    }
  }

  advance(now: number) {
    if (!this.pending) {
      return false
    }
    if (this.lastFrame === null) {
      this.lastFrame = now
      return false
    }
    // A stalled frame must not release a large burst. Long replies catch up gently.
    const elapsed = Math.max(0, Math.min(64, now - this.lastFrame))
    this.lastFrame = now
    const backlog = this.target.length - this.position
    // Stretch a small buffer across gaps in the stream and finish the tail promptly.
    const rate = Math.min(90, (this.streaming ? 10 : 30) + backlog * 3)
    this.credit += (elapsed * rate) / 1000
    const count = Math.floor(this.credit)
    this.credit -= count
    const before = this.position
    for (let index = 0; index < count && this.pending; index += 1) {
      // Citation markers are renderer metadata, not text to type out.
      const citation = this.target.startsWith('[citation:', this.position)
        ? /^\[citation:\d+\]/u.exec(this.target.slice(this.position))
        : null
      if (citation) {
        this.position += citation[0].length
        continue
      }
      const segment = this.segments?.containing(this.position)
      this.position = segment
        ? segment.index + segment.segment.length
        : this.position + ((this.target.codePointAt(this.position) ?? 0) > 0xffff ? 2 : 1)
    }
    if (!this.pending) {
      this.active = this.streaming
      this.lastFrame = null
      this.credit = 0
    }
    return this.position !== before
  }
}

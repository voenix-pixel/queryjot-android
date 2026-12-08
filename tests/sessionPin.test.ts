import assert from 'node:assert/strict'
import test from 'node:test'
import { readSessionFile, readSessionIndex } from '../src/services/chat/history/schema.js'
import { toLocalSession } from '../src/services/chat/history/toLocal.js'
import { groupSessions } from '../src/services/chat/sessionGroups.js'
import { toSessionSummary, type Session } from '../src/services/chat/types.js'

Object.assign(globalThis, { __API_ORIGIN__: 'http://127.0.0.1' })
const { toIndexEntry, toSessionFile } = await import('../src/services/chat/history/toArchive.js')

const now = new Date(2026, 10, 29, 12).getTime()
const yesterday = new Date(2026, 10, 28, 12).getTime()
const older = new Date(2026, 8, 1, 12).getTime()

const session = (id: string, updatedAt: number, pinned?: boolean): Session => ({
  id,
  title: id,
  createdAt: updatedAt,
  updatedAt,
  messages: [],
  ...(pinned === undefined ? {} : { pinned }),
})

test('置顶会话只在顶部出现，同组保留时间顺序，取消置顶后回到原来的日期分组', () => {
  const recent = session('recent', now)
  const pinnedYesterday = session('pinned-yesterday', yesterday, true)
  const pinnedOlder = session('pinned-older', older, true)
  const groups = groupSessions([recent, pinnedYesterday, pinnedOlder].map(toSessionSummary), now)
  assert.deepEqual(
    groups.map(({ key, sessions }) => [key, sessions.map(({ id }) => id)]),
    [
      ['pinned', [pinnedYesterday.id, pinnedOlder.id]],
      ['sessionHistoryTimelineLabelToday', [recent.id]],
    ]
  )

  const unpinned = { ...pinnedYesterday, pinned: false }
  const restored = groupSessions([recent, unpinned].map(toSessionSummary), now)
  assert.deepEqual(
    restored.map(({ key, sessions }) => [key, sessions.map(({ id }) => id)]),
    [
      ['sessionHistoryTimelineLabelToday', [recent.id]],
      ['sessionHistoryTimelineLabelYesterday', [pinnedYesterday.id]],
    ]
  )
})

test('ZIP 会话文件和索引保留置顶，旧归档缺少字段时视为未置顶', () => {
  const archived = toSessionFile(session('pinned', older, true), () => null)
  const index = toIndexEntry(archived)
  assert.equal(readSessionIndex([index])[0].pinned, true)
  assert.equal(toLocalSession(readSessionFile(archived)).session.pinned, true)

  const legacy: Record<string, unknown> = { ...archived }
  Reflect.deleteProperty(legacy, 'pinned')
  assert.equal(toLocalSession(readSessionFile(legacy)).session.pinned, false)
  assert.equal(toSessionFile(session('legacy', older), () => null).pinned, false)
})

import clsx from 'clsx'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslate } from '../../i18n/index.js'
import {
  IconChevronRightOutline14,
  IconCloseOutline16,
  IconPanelLeftOutline16,
  IconSearchOutline16,
  IconSettingsOutline16,
  NewChatIcon,
} from '../base/icons.js'
import { setSiderCollapsed } from '../../services/settings.js'
import { groupSessions } from '../../services/chat/sessionGroups.js'
import { newChat, removeSession, useChatStore } from '../../services/chat/store.js'
import type { SessionSummary } from '../../services/chat/types.js'
import { Button } from '../base/Button.js'
import { AppMark } from '../base/AppMark.js'
import { IconButton } from '../base/IconButton.js'
import { Modal } from '../base/Modal.js'
import { usePresence } from '../base/motion.js'
import { registerDismissLayer } from '../../platform/dismissal.js'
import { showToast } from '../base/toastState.js'
import { openSettings } from '../settings/settingsDialogState.js'
import { closeMobileSider, useMobileSider } from './mobileSiderState.js'
import { SessionItem } from './SessionItem.js'
import { useHistorySearch } from './useHistorySearch.js'
import { openHistorySearchHit } from './historySearchNavigation.js'
import styles from './Sider.module.css'

/** 展开的侧边栏：名称与收起按钮、开启新对话、按时间分组的会话列表、底部设置；移动端放在抽屉里，收起按钮关闭抽屉 */
export const Sider = ({ mobile = false }: { mobile?: boolean }) => {
  const t = useTranslate()
  const sessions = useChatStore((state) => state.sessions)
  const activeId = useChatStore((state) => state.activeId)
  const [now, setNow] = useState(Date.now)
  const groups = useMemo(() => groupSessions(sessions, now, t), [sessions, now, t])
  const [deleting, setDeleting] = useState<SessionSummary | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const searchButton = useRef<HTMLButtonElement>(null)
  const exitSearch = () => {
    setQuery('')
    setSearching(false)
    requestAnimationFrame(() => searchButton.current?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    if (!searching) {
      return
    }
    const layer = registerDismissLayer(exitSearch)
    return layer.remove
  }, [searching])
  const search = useHistorySearch(query)
  const resultsId = useId()

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      const midnight = new Date(time).setHours(24, 0, 0, 0)
      timer = setTimeout(refresh, midnight - time)
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }
    refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <div className={clsx(styles.sider, mobile && styles.mobile)} data-searching={searching}>
      <div className={styles.top}>
        <div className={styles.brand}>
          <AppMark className={styles.appMark} />
          <div className={styles.appName}>{t('appName')}</div>
        </div>
        <IconButton
          size={mobile ? 'xl' : 'm'}
          icon={mobile ? <IconCloseOutline16 /> : <IconPanelLeftOutline16 />}
          tooltip={t('collapseSiderbarButton')}
          tooltipPlacement="bottom"
          onClick={() => (mobile ? closeMobileSider() : setSiderCollapsed(true))}
        />
      </div>
      <button
        type="button"
        className={styles.newChat}
        aria-label={t('newChat')}
        onClick={() => {
          newChat()
          closeMobileSider()
        }}
      >
        <span className={styles.newChatIcon}>
          <NewChatIcon />
        </span>
        {mobile ? null : t('newChat')}
      </button>
      {mobile && !searching ? (
        <button
          type="button"
          ref={searchButton}
          className={styles.searchLaunch}
          onClick={() => setSearching(true)}
        >
          <IconSearchOutline16 />
          {t('historySearchPlaceholder')}
        </button>
      ) : (
        <div className={styles.searchField}>
          {mobile ? (
            <IconButton
              size="xl"
              icon={<IconChevronRightOutline14 />}
              className={styles.searchBack}
              aria-label={t('backToHistory')}
              onClick={exitSearch}
            />
          ) : (
            <IconSearchOutline16 />
          )}
          <input
            type="search"
            autoFocus={mobile}
            value={query}
            placeholder={t('historySearchPlaceholder')}
            aria-label={t('historySearchPlaceholder')}
            aria-controls={resultsId}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && (query || searching)) {
                event.stopPropagation()
                if (searching) {
                  exitSearch()
                } else {
                  setQuery('')
                }
              }
            }}
          />
          {query ? (
            <IconButton
              icon={<IconCloseOutline16 />}
              aria-label={t('historySearchClear')}
              onClick={() => setQuery('')}
            />
          ) : null}
        </div>
      )}
      <div className={styles.listWrap}>
        <div id={resultsId} className={styles.list} aria-busy={search.loading}>
          {query.trim() ? (
            <>
              <div className={styles.searchStatus} role="status" aria-live="polite">
                {t(
                  search.loading
                    ? 'historySearching'
                    : search.error
                      ? 'historySearchFailed'
                      : search.hits.length
                        ? 'historySearchCount'
                        : 'historySearchEmpty',
                  { count: search.hits.length }
                )}
                {search.error ? (
                  <Button variant="outlined" size="s" onClick={search.retry}>
                    {t('retry')}
                  </Button>
                ) : null}
              </div>
              {search.hits.map((hit) => (
                <button
                  key={hit.session.id}
                  type="button"
                  className={styles.searchHit}
                  onClick={() => openHistorySearchHit(hit)}
                >
                  <span className={styles.hitTitle}>{hit.session.title || t('untitledChat')}</span>
                  {hit.preview ? <span className={styles.hitPreview}>{hit.preview}</span> : null}
                </button>
              ))}
            </>
          ) : searching ? null : groups.length ? (
            groups.map((group) => (
              <div key={group.key} className={styles.section}>
                <div className={styles.sectionHeader}>{group.label}</div>
                {group.sessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    active={session.id === activeId}
                    onDelete={() => setDeleting(session)}
                  />
                ))}
              </div>
            ))
          ) : (
            <div className={styles.searchStatus}>{t('historyEmpty')}</div>
          )}
        </div>
      </div>
      <div className={styles.bottom}>
        <button type="button" className={styles.settings} onClick={() => openSettings('general')}>
          <span className={styles.settingsIcon}>
            {mobile ? <AppMark className={styles.appMark} /> : <IconSettingsOutline16 />}
          </span>
          <span className={styles.settingsLabel}>{mobile ? t('appName') : t('settings')}</span>
          {mobile ? <span className={styles.settingsLink}>{t('settings')}</span> : null}
        </button>
      </div>
      {deleting ? (
        <Modal
          title={t('deleteSessionModalContentTitle')}
          onClose={() => {
            if (!deletePending) {
              setDeleting(null)
            }
          }}
          footer={
            <>
              <Button variant="outlined" disabled={deletePending} onClick={() => setDeleting(null)}>
                {t('cancel')}
              </Button>
              <Button
                variant="danger"
                disabled={deletePending}
                onClick={async () => {
                  setDeletePending(true)
                  try {
                    if (await removeSession(deleting.id)) {
                      setDeleting(null)
                    } else {
                      showToast({ key: 'sessionDeleteFailed', type: 'error' })
                    }
                  } finally {
                    setDeletePending(false)
                  }
                }}
              >
                {t('delete')}
              </Button>
            </>
          }
        >
          {t('deleteSessionWithFilesDescription')}
        </Modal>
      ) : null}
    </div>
  )
}

/** 移动端抽屉：浮在页面上方，点空白区域关闭。 */
export const MobileSider = ({ dragging }: { dragging: boolean }) => {
  const t = useTranslate()
  const open = useMobileSider((state) => state.open)
  const present = usePresence(open || dragging)
  return (
    <>
      <button
        type="button"
        aria-label={t('collapseSiderbarButton')}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        className={styles.drawerMask}
        data-state={open ? 'open' : 'closed'}
        onClick={closeMobileSider}
      />
      <div
        className={styles.drawer}
        data-history-drawer=""
        data-state={open ? 'open' : 'closed'}
        ref={(element) => {
          if (element) {
            element.inert = !open
          }
        }}
      >
        {present ? <Sider mobile /> : null}
      </div>
    </>
  )
}

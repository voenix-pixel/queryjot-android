import clsx from 'clsx'
import { memo, useState } from 'react'
import { useTranslate } from '../../i18n/index.js'
import { saveMarkdownFile } from '../../platform/files.js'
import {
  IconDownloadOutline16,
  IconEditOutline16,
  IconEllipsisOutline16,
  IconPinOutline16,
  IconTrashOutline16,
} from '../base/icons.js'
import {
  exportSessionMarkdown,
  renameSession,
  selectSession,
  setSessionPinned,
} from '../../services/chat/store.js'
import type { SessionSummary } from '../../services/chat/types.js'
import { IconButton } from '../base/IconButton.js'
import { Menu } from '../base/Menu.js'
import { showToast } from '../base/toastState.js'
import { closeMobileSider } from './mobileSiderState.js'
import styles from './SessionItem.module.css'

let exportingMarkdown = false

const exportMarkdown = async (id: string) => {
  if (exportingMarkdown) {
    return
  }
  exportingMarkdown = true
  try {
    const { name, content } = await exportSessionMarkdown(id)
    if (await saveMarkdownFile(name, content)) {
      showToast({ key: 'sessionMarkdownSaved' })
    }
  } catch {
    showToast({ key: 'sessionMarkdownFailed', type: 'error' })
  } finally {
    exportingMarkdown = false
  }
}

export const SessionItem = memo(function SessionItem({
  session,
  active,
  onDelete,
}: {
  session: SessionSummary
  active: boolean
  onDelete: () => void
}) {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const displayTitle = session.title || t('untitledChat')

  if (editing) {
    const finish = (title: string) => {
      setEditing(false)
      if (title.trim() && title.trim() !== displayTitle) {
        renameSession(session.id, title.trim())
      }
    }
    return (
      <input
        className={styles.renameInput}
        defaultValue={displayTitle}
        autoFocus
        onFocus={(event) => event.target.select()}
        onBlur={(event) => finish(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            finish(event.currentTarget.value)
          } else if (event.key === 'Escape') {
            setEditing(false)
          }
        }}
      />
    )
  }

  return (
    <div
      className={clsx(styles.item, active && styles.active)}
      onClick={() => {
        selectSession(session.id)
        closeMobileSider()
      }}
    >
      <div className={styles.title}>{displayTitle}</div>
      <div className={styles.action} onClick={(event) => event.stopPropagation()}>
        <Menu
          options={[
            {
              key: 'pin',
              label: t(session.pinned ? 'sessionUnpin' : 'sessionPin'),
              icon: <IconPinOutline16 />,
              onSelect: () => {
                void setSessionPinned(session.id, !session.pinned).then((saved) => {
                  if (!saved) {
                    showToast({ key: 'sessionPinUpdateFailed', type: 'error' })
                  }
                })
              },
            },
            {
              key: 'markdown',
              label: t('sessionExportMarkdown'),
              icon: <IconDownloadOutline16 />,
              onSelect: () => void exportMarkdown(session.id),
            },
            {
              key: 'rename',
              label: t('sessionItemMenuRenameOption'),
              icon: <IconEditOutline16 />,
              onSelect: () => setEditing(true),
            },
            {
              key: 'delete',
              label: t('delete'),
              icon: <IconTrashOutline16 />,
              danger: true,
              onSelect: onDelete,
            },
          ]}
        >
          {({ toggle }) => (
            <IconButton icon={<IconEllipsisOutline16 />} aria-label={t('more')} onClick={toggle} />
          )}
        </Menu>
      </div>
    </div>
  )
})

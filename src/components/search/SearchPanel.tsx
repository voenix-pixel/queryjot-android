import { useTranslate } from '../../i18n/index.js'
import { useRef } from 'react'
import { usePresence } from '../base/motion.js'
import { IconCloseOutline16 } from '../base/icons.js'
import { IconButton } from '../base/IconButton.js'
import { closeSearchPanel, useSearchPanel } from './searchPanelState.js'
import { SourceCard } from './SourceCard.js'
import styles from './SearchPanel.module.css'

/** 右侧「搜索结果」面板 */
export const SearchPanel = () => {
  const t = useTranslate()
  const entry = useSearchPanel((state) => state.entry)
  const sources = useSearchPanel((state) => state.sources)
  const present = usePresence(entry !== null)
  const lastSources = useRef(sources)
  if (entry) {
    lastSources.current = sources
  }
  if (!present) {
    return null
  }
  return (
    <aside
      className={styles.panel}
      data-state={entry ? 'open' : 'closed'}
      ref={(element) => {
        if (element) {
          element.inert = !entry
        }
      }}
    >
      <div className={styles.header}>
        <div role="heading" className={styles.title}>
          {t('searchResult')}
        </div>
        <IconButton
          icon={<IconCloseOutline16 />}
          aria-label={t('close')}
          onClick={closeSearchPanel}
        />
      </div>
      <div className={styles.content}>
        {lastSources.current.map((source) => (
          <SourceCard key={source.url} source={source} className={styles.item} />
        ))}
      </div>
    </aside>
  )
}

import { useIsMobile } from '../../app/viewport.js'
import { useTranslate } from '../../i18n/index.js'
import { useSettings } from '../../services/settings.js'
import { ChatInput } from '../chatInput/ChatInput.js'
import { AppMark } from '../base/AppMark.js'
import { IconChevronRightOutline14 } from '../base/icons.js'
import { openSettings } from '../settings/settingsDialogState.js'
import { MobileHeader } from './MobileHeader.js'
import styles from './Welcome.module.css'

/** 新对话：问候语 + 输入框。桌面端居中；移动端输入框吸底 */
export const Welcome = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const needsApiKey = useSettings((state) => !state.apiKey)
  return (
    <div className={styles.container}>
      {isMobile ? <MobileHeader /> : null}
      <div className={styles.welcome}>
        <div className={styles.intro}>
          <AppMark className={styles.appMark} />
          <h1 className={styles.greeting}>{t('welcomeMessageChat250808')}</h1>
          {isMobile && needsApiKey ? (
            <button
              type="button"
              className={styles.keyAction}
              aria-haspopup="dialog"
              onClick={() => openSettings('data')}
            >
              {t('apiKeySetup')}
              <IconChevronRightOutline14 />
            </button>
          ) : null}
        </div>
        <ChatInput sessionId={null} />
        {isMobile ? <div className={styles.caveat}>{t('contentCaveat')}</div> : null}
      </div>
    </div>
  )
}

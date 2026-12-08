import { useTranslate } from '../../i18n/index.js'
import { isNativeAndroid } from '../../platform/runtime.js'
import { IconChevronRightOutline14 } from '../base/icons.js'
import { Modal } from '../base/Modal.js'
import { usePresence } from '../base/motion.js'
import styles from './AttachmentPicker.module.css'

export const AttachmentPicker = ({
  open,
  onClose,
  onPick,
}: {
  open: boolean
  onClose: () => void
  onPick: (kind: 'camera' | 'image' | 'file') => void
}) => {
  const t = useTranslate()
  const present = usePresence(open)
  return present ? (
    <Modal
      open={open}
      title={t('addAttachment')}
      closable
      className={styles.sheet}
      onClose={onClose}
    >
      <div className={styles.options}>
        {isNativeAndroid() ? (
          <button type="button" className={styles.option} onClick={() => onPick('camera')}>
            <span className={styles.icon}>
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path
                  d="M5 8h4l2-3h6l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="14" cy="15" r="4" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </span>
            <span className={styles.optionText}>
              <span className={styles.label}>{t('attachmentCamera')}</span>
              <span className={styles.hint}>{t('attachmentCameraHint')}</span>
            </span>
            <span className={styles.chevron} aria-hidden="true">
              <IconChevronRightOutline14 />
            </span>
          </button>
        ) : null}
        <button type="button" className={styles.option} onClick={() => onPick('image')}>
          <span className={styles.icon}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect
                x="4"
                y="4"
                width="20"
                height="20"
                rx="5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle cx="18.5" cy="9.5" r="2" fill="currentColor" />
              <path
                d="m4.5 19 5.5-6 6 6 3-3 4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className={styles.optionText}>
            <span className={styles.label}>{t('attachmentImage')}</span>
            <span className={styles.hint}>{t('attachmentImageHint')}</span>
          </span>
          <span className={styles.chevron} aria-hidden="true">
            <IconChevronRightOutline14 />
          </span>
        </button>
        <button type="button" className={styles.option} onClick={() => onPick('file')}>
          <span className={styles.icon}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path
                d="M16 3.5H8A3.5 3.5 0 0 0 4.5 7v14A3.5 3.5 0 0 0 8 24.5h12a3.5 3.5 0 0 0 3.5-3.5V11L16 3.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M16 3.5V11h7.5M9 15h10M9 19h7"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className={styles.optionText}>
            <span className={styles.label}>{t('attachmentFile')}</span>
            <span className={styles.hint}>{t('attachmentFileHint')}</span>
          </span>
          <span className={styles.chevron} aria-hidden="true">
            <IconChevronRightOutline14 />
          </span>
        </button>
      </div>
    </Modal>
  ) : null
}

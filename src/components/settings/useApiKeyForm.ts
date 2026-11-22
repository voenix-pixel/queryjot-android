import { useEffect, useRef, useState } from 'react'
import { ApiError, verifyApiKey } from '../../services/api/client.js'
import { classifyApiError } from '../../services/api/errors.js'
import { setApiKey } from '../../services/settings.js'
import { useTranslate } from '../../i18n/index.js'

/** 输入 API Key 后先用 GET /models 校验，通过才保存 */
export const useApiKeyForm = (onSaved?: () => void, active = true) => {
  const t = useTranslate()
  const [value, setValue] = useState('')
  const [verifying, setVerifying] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const [failure, setFailure] = useState<{
    cause: unknown
    stage: 'verify' | 'save'
    timedOut: boolean
  } | null>(null)
  useEffect(() => {
    if (!active) {
      setVerifying(false)
    }
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [active])
  const cause = failure?.cause
  const error =
    failure === null
      ? null
      : failure.stage === 'save'
        ? t('apiKeySaveFailed')
        : failure.timedOut
          ? t('apiKeyVerificationTimedOut')
          : classifyApiError(cause) === 'unauthorized'
            ? t('apiKeyInvalid')
            : classifyApiError(cause) === 'network'
              ? t('commonNetworkErrorToast')
              : t('apiKeyVerificationFailed', {
                  message:
                    cause instanceof ApiError && cause.localMessage
                      ? t(cause.localMessage.key, cause.localMessage.params)
                      : cause instanceof Error
                        ? cause.message
                        : String(cause),
                })

  const submit = async () => {
    const apiKey = value.trim()
    if (!active || !apiKey || pending.current) {
      return
    }
    const controller = new AbortController()
    pending.current = controller
    let timedOut = false
    let stage: 'verify' | 'save' = 'verify'
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 20_000)
    setVerifying(true)
    setFailure(null)
    try {
      await verifyApiKey(apiKey, controller.signal)
      clearTimeout(timer)
      controller.signal.throwIfAborted()
      stage = 'save'
      await setApiKey(apiKey)
      if (pending.current === controller && !controller.signal.aborted) {
        setValue('')
        onSaved?.()
      }
    } catch (e) {
      if (pending.current === controller && (!controller.signal.aborted || timedOut)) {
        setFailure({ cause: e, stage, timedOut })
      }
    } finally {
      clearTimeout(timer)
      if (pending.current === controller) {
        pending.current = null
        setVerifying(false)
      }
    }
  }

  return { value, setValue, verifying, error, submit }
}

import { useEffect, useState } from 'react'
import { loadFile } from '../../services/chat/db.js'

/** 从 IndexedDB 读取附件原件。undefined 表示加载中，null 表示原件不可用。 */
export const useFileUrl = (id: string | null) => {
  const [fileUrl, setFileUrl] = useState<{ id: string; url: string | null } | null>(null)
  useEffect(() => {
    if (id === null) {
      return
    }
    let objectUrl: string | null = null
    let cancelled = false
    void loadFile(id)
      .then((blob) => {
        if (!cancelled) {
          objectUrl = blob ? URL.createObjectURL(blob) : null
          setFileUrl({ id, url: objectUrl })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFileUrl({ id, url: null })
        }
      })
    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [id])
  return fileUrl?.id === id ? fileUrl.url : undefined
}

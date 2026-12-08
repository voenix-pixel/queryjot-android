import { registerPlugin } from '@capacitor/core'
import { isNativeAndroid } from './runtime.js'

const markdownExport = registerPlugin<{
  save(options: { name: string; content: string }): Promise<{ saved: boolean }>
}>('MarkdownExport')

const downloadFile = (name: string, blob: Blob) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const saveMarkdownFile = async (name: string, content: string): Promise<boolean> => {
  if (isNativeAndroid()) {
    return (await markdownExport.save({ name, content })).saved
  }
  downloadFile(name, new Blob([content], { type: 'text/markdown;charset=utf-8' }))
  return true
}

const readBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '')
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read export file'))
    reader.readAsDataURL(blob)
  })

/** Android 使用系统分享/保存面板，网页继续使用下载链接。 */
export const saveExportFile = async (name: string, blob: Blob): Promise<void> => {
  if (!isNativeAndroid()) {
    downloadFile(name, blob)
    return
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ])
  const filename = name.replace(/[^\p{L}\p{N}_.-]/gu, '_')
  const { uri } = await Filesystem.writeFile({
    path: `exports/${Date.now()}-${filename}`,
    directory: Directory.Cache,
    data: await readBase64(blob),
    recursive: true,
  })
  // 分享目标异步读取该文件，不能在面板关闭时立刻删除；交由系统清理缓存。
  await Share.share({ title: name, files: [uri] })
}

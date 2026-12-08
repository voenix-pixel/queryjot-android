import { translate } from '../../i18n/index.js'
import { getVisibleMessages } from './branches.js'
import { describeReply } from './describe.js'
import { getReplyText } from './reply.js'
import type { Session } from './types.js'

const escapeInline = (text: string) =>
  text.replace(/\s+/gu, ' ').replace(/[\\`*_{}[\]<>#~|!&]/gu, '\\$&')

export const toSessionMarkdown = (session: Session, t = translate) => {
  const title = session.title.trim().replace(/\s+/gu, ' ') || t('untitledChat')
  const stem = Array.from(title.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_'))
    .slice(0, 60)
    .join('')
    .trimEnd()
  const sections = [`# ${escapeInline(title)}`]

  for (const message of getVisibleMessages(session)) {
    if (message.role === 'user') {
      sections.push(`## ${t('sessionMarkdownUser')}`)
      if (message.files.length) {
        const files = message.files.map((file) => `- ${escapeInline(file.name)}`).join('\n')
        sections.push(`${t('sessionMarkdownAttachments')}\n\n${files}`)
      }
      if (message.content) {
        sections.push(message.content)
      }
      continue
    }

    sections.push(`## ${t('sessionMarkdownAssistant')}`)
    const answer =
      message.stopReason === 'refusal'
        ? (describeReply(message)?.text ?? '')
        : getReplyText(message)
    if (!answer.trim()) {
      sections.push(`*${t('sessionMarkdownNoAnswer')}*`)
      continue
    }
    if (message.status !== 'done') {
      sections.push(`*${t('sessionMarkdownIncomplete')}*`)
    }
    sections.push(answer)
  }

  return { name: `${t('appName')} - ${stem}.md`, content: sections.join('\n\n') + '\n' }
}

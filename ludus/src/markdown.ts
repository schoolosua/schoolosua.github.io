import DOMPurify from 'dompurify'
import { marked } from 'marked'

marked.setOptions({
  gfm: true,
  breaks: true,
})

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

/**
 * Перетворює Markdown від ШІ на безпечний HTML.
 * DOMPurify захищає від вставки скриптів у відповідь моделі.
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown.trim()) return ''
  const html = marked.parse(markdown, { async: false, gfm: true, breaks: true }) as string
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'iframe', 'form', 'input', 'button', 'object', 'embed'],
  })
}

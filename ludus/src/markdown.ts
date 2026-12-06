import DOMPurify from 'dompurify'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { marked, type TokenizerAndRendererExtension } from 'marked'

marked.setOptions({
  gfm: true,
  breaks: true,
})

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'htmlAndMathml',
    })
  } catch {
    return escapeHtml(displayMode ? `$$${tex}$$` : `$${tex}$`)
  }
}

/**
 * Формули до і після Markdown-парсингу захищені окремими токенами,
 * щоб `_` та `*` у LaTeX не сприймалися як курсив/жирний шрифт.
 */
const blockMath: TokenizerAndRendererExtension = {
  name: 'blockMath',
  level: 'block',
  start(src) {
    return src.match(/^\s*\$\$/m)?.index
  },
  tokenizer(src) {
    const match = /^\$\$[ \t]*\n?([\s\S]+?)\n?\$\$[ \t]*(?:\n|$)/.exec(src)
    if (!match) return undefined
    return { type: 'blockMath', raw: match[0], text: match[1].trim() }
  },
  renderer(token) {
    return `<div class="math-block">${renderMath(String(token.text ?? ''), true)}</div>`
  },
}

const inlineMath: TokenizerAndRendererExtension = {
  name: 'inlineMath',
  level: 'inline',
  start(src) {
    return src.match(/\$|\\\(|\\\[/)?.index
  },
  tokenizer(src) {
    const display =
      /^\$\$([\s\S]+?)\$\$/.exec(src) ?? /^\\\[([\s\S]+?)\\\]/.exec(src)
    if (display) {
      return { type: 'inlineMath', raw: display[0], text: display[1].trim(), displayMode: true }
    }

    const inline =
      /^\\\(([\s\S]+?)\\\)/.exec(src) ?? /^\$(?!\$)((?:\\.|[^$\\])+?)\$/.exec(src)
    if (inline) {
      return { type: 'inlineMath', raw: inline[0], text: inline[1].trim(), displayMode: false }
    }
    return undefined
  },
  renderer(token) {
    return renderMath(String(token.text ?? ''), Boolean(token.displayMode))
  },
}

marked.use({ extensions: [blockMath, inlineMath] })

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

/**
 * Перетворює Markdown від ШІ на безпечний HTML.
 * DOMPurify захищає від вставки скриптів у відповідь моделі.
 * KaTeX-розмітка додається як звичайні span/math-елементи й проходить санітизацію.
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown.trim()) return ''
  const html = marked.parse(markdown, { async: false, gfm: true, breaks: true }) as string
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'iframe', 'form', 'input', 'button', 'object', 'embed'],
  })
}

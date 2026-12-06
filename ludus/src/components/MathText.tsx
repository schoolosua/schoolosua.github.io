import { Fragment, useMemo } from 'react'
import katex from 'katex'
import 'katex/contrib/mhchem'

interface MathPart {
  math: boolean
  value: string
  html?: string
  display?: boolean
}

const MATH_PATTERN =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\$)(?:\\.|[^$\\])+?\$)/g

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
    return ''
  }
}

function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = []
  let lastIndex = 0

  for (const match of text.matchAll(MATH_PATTERN)) {
    const raw = match[0]
    const index = match.index ?? 0
    if (index > lastIndex) parts.push({ math: false, value: text.slice(lastIndex, index) })

    const display = raw.startsWith('$$') || raw.startsWith('\\[')
    const tex = display
      ? raw.slice(2, -2).trim()
      : raw.startsWith('\\(')
        ? raw.slice(2, -2).trim()
        : raw.slice(1, -1).trim()
    const html = renderMath(tex, display)

    if (html) parts.push({ math: true, value: raw, html, display })
    else parts.push({ math: false, value: raw })

    lastIndex = index + raw.length
  }

  if (lastIndex < text.length) parts.push({ math: false, value: text.slice(lastIndex) })
  return parts
}

/**
 * Показує звичайний текст, у якому формули записані в LaTeX ($...$, $$...$$,
 * \(...\), \[...\]). Використовується для полів тестів і флеш-карток,
 * які не проходять через Markdown-рендер.
 */
export default function MathText({ text }: { text: string }) {
  const parts = useMemo(() => splitMath(text), [text])

  return (
    <>
      {parts.map((part, index) =>
        part.math && part.html ? (
          <span
            key={index}
            className={part.display ? 'math-inline math-display' : 'math-inline'}
            dangerouslySetInnerHTML={{ __html: part.html }}
          />
        ) : (
          <Fragment key={index}>{part.value}</Fragment>
        ),
      )}
    </>
  )
}

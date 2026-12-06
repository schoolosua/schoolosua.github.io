import type { Flashcard, FlashcardSet, QuizQuestion, QuizSet } from './types'

function pickString(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

/** Дістає JSON навіть тоді, коли модель додала ```json або текст навколо. */
export function parseJsonLoose(raw: string): unknown {
  const trimmed = raw.trim()
  if (!trimmed) throw new Error('Порожня відповідь.')

  try {
    return JSON.parse(trimmed)
  } catch {
    // пробуємо далі — модель могла обгорнути JSON у markdown
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]) {
    const inner = fenced[1].trim()
    try {
      return JSON.parse(inner)
    } catch {
      try {
        return JSON.parse(inner.replace(/,\s*([}\]])/g, '$1'))
      } catch {
        // продовжуємо пошук
      }
    }
  }

  const firstBrace = trimmed.indexOf('{')
  const firstBracket = trimmed.indexOf('[')
  const starts = [firstBrace, firstBracket].filter((index) => index >= 0)
  if (!starts.length) throw new Error('У відповіді немає JSON.')

  const start = Math.min(...starts)
  const endBrace = trimmed.lastIndexOf('}')
  const endBracket = trimmed.lastIndexOf(']')
  const end = Math.max(endBrace, endBracket)
  if (end <= start) throw new Error('Не вдалося знайти завершення JSON.')

  const candidate = trimmed.slice(start, end + 1)
  try {
    return JSON.parse(candidate)
  } catch {
    try {
      return JSON.parse(candidate.replace(/,\s*([}\]])/g, '$1'))
    } catch {
      throw new Error('Відповідь AI не є валідним JSON. Спробуйте ще раз або оберіть іншу модель.')
    }
  }
}

function normalizeQuestion(source: Record<string, unknown>): QuizQuestion | null {
  const question = pickString(source, ['question', 'text', 'prompt', 'title'])
  if (!question) return null

  let optionsRaw = source.options ?? source.answers ?? source.choices ?? source.variants
  if (optionsRaw && !Array.isArray(optionsRaw) && typeof optionsRaw === 'object') {
    optionsRaw = Object.values(optionsRaw as Record<string, unknown>)
  }
  if (!Array.isArray(optionsRaw)) return null

  const options = optionsRaw
    .map((option) => (typeof option === 'string' ? option.trim() : String(option ?? '').trim()))
    .filter(Boolean)

  if (options.length < 2) return null

  const correctRaw =
    source.correctIndex ??
    source.correct_index ??
    source.answerIndex ??
    source.answer_index ??
    source.correct ??
    source.answer

  let correctIndex = 0

  if (typeof correctRaw === 'number' && Number.isFinite(correctRaw)) {
    correctIndex = Math.trunc(correctRaw)
  } else if (typeof correctRaw === 'string') {
    const parsed = Number.parseInt(correctRaw.trim(), 10)
    if (Number.isFinite(parsed)) {
      correctIndex = parsed
    } else if (/^[a-d]$/i.test(correctRaw.trim())) {
      correctIndex = correctRaw.trim().toLowerCase().charCodeAt(0) - 97
    } else {
      const found = options.findIndex(
        (option) => option.toLowerCase() === correctRaw.trim().toLowerCase(),
      )
      if (found >= 0) correctIndex = found
    }
  }

  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
    correctIndex = 0
  }

  const explanation = pickString(source, ['explanation', 'explain', 'rationale', 'comment'])

  return {
    question,
    options: options.slice(0, 6),
    correctIndex: Math.min(correctIndex, Math.min(options.length, 6) - 1),
    ...(explanation ? { explanation } : {}),
  }
}

export function parseQuizSet(raw: string, fallbackTitle: string): QuizSet {
  const parsed = parseJsonLoose(raw)
  const root = Array.isArray(parsed) ? { questions: parsed } : asRecord(parsed)

  const rawQuestions = Array.isArray(root.questions)
    ? root.questions
    : Array.isArray(root.items)
      ? root.items
      : Array.isArray(root.quiz)
        ? root.quiz
        : []

  const questions = rawQuestions
    .map((item) => normalizeQuestion(asRecord(item)))
    .filter((item): item is QuizQuestion => item !== null)
    .slice(0, 50)

  if (!questions.length) {
    throw new Error('У JSON не знайдено жодного коректного питання. Спробуйте згенерувати ще раз.')
  }

  const timeRaw = root.timePerQuestion ?? root.time_per_question
  const timePerQuestion =
    typeof timeRaw === 'number' && timeRaw >= 10 && timeRaw <= 180
      ? Math.round(timeRaw)
      : typeof timeRaw === 'string' && Number(timeRaw) >= 10
        ? Math.round(Number(timeRaw))
        : undefined

  return {
    title: pickString(root, ['title', 'name']) || fallbackTitle,
    description: pickString(root, ['description', 'instructions', 'intro']),
    ...(timePerQuestion ? { timePerQuestion } : {}),
    questions,
  }
}

export function parseFlashcardSet(raw: string, fallbackTitle: string): FlashcardSet {
  const parsed = parseJsonLoose(raw)
  const root = Array.isArray(parsed) ? { cards: parsed } : asRecord(parsed)

  const rawCards = Array.isArray(root.cards)
    ? root.cards
    : Array.isArray(root.items)
      ? root.items
      : []

  const cards = rawCards
    .map((item) => {
      const source = asRecord(item)
      const front = pickString(source, ['front', 'term', 'question', 'prompt', 'word'])
      const back = pickString(source, ['back', 'definition', 'answer', 'meaning', 'translation'])
      const hint = pickString(source, ['hint', 'clue'])
      if (!front || !back) return null
      const card: Flashcard = {
        front,
        back,
        ...(hint ? { hint } : {}),
      }
      return card
    })
    .filter((card): card is Flashcard => card !== null)
    .slice(0, 100)

  if (!cards.length) {
    throw new Error('У JSON не знайдено жодної коректної картки. Спробуйте згенерувати ще раз.')
  }

  return {
    title: pickString(root, ['title', 'name']) || fallbackTitle,
    description: pickString(root, ['description', 'instructions', 'intro']),
    cards,
  }
}

function cleanInline(text: string): string {
  return text
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^>\s+/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .trim()
}

/** Бере перший змістовий заголовок Markdown як назву матеріалу. */
export function titleFromMarkdown(raw: string, fallback: string): string {
  const heading = raw.match(/^\s*#{1,3}\s+(.+)$/m)
  if (heading?.[1]) return cleanInline(heading[1]).slice(0, 100)

  const firstLine = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => Boolean(line) && !/^[-*_]{3,}$/.test(line))

  if (firstLine) return cleanInline(firstLine).slice(0, 100)
  return fallback
}

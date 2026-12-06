import type { AiSettings } from './types'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface StreamChatOptions {
  settings: AiSettings
  messages: ChatMessage[]
  signal?: AbortSignal
  onDelta: (fullText: string, chunk: string) => void
}

function chatCompletionsUrl(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '')
  if (!base) throw new Error('Не вказано базову адресу API. Відкрийте налаштування AI.')
  if (base.endsWith('/chat/completions')) return base
  return `${base}/chat/completions`
}

function headersFor(settings: AiSettings): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (settings.apiKey.trim()) {
    headers.Authorization = `Bearer ${settings.apiKey.trim()}`
  }
  if (settings.providerId === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin
    headers['X-Title'] = 'SchoolOS Ludus'
  }
  return headers
}

async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => '')
  if (text) {
    try {
      const data = JSON.parse(text) as {
        error?: { message?: string } | string
        message?: string
      }
      if (typeof data.error === 'string') return data.error
      if (data.error?.message) return data.error.message
      if (data.message) return data.message
    } catch {
      // не JSON — повертаємо текст як є
    }
    return text.slice(0, 600)
  }
  return `Провайдер повернув помилку ${response.status}.`
}

/** Витягує текст відповіді з незмінного JSON-формату (коли провайдер не стрімить). */
function contentFromJson(data: unknown): string {
  const payload = data as {
    choices?: Array<{
      message?: { content?: string | null }
      text?: string
    }>
  }
  const choice = payload?.choices?.[0]
  const content = choice?.message?.content ?? choice?.text
  return typeof content === 'string' ? content : ''
}

/**
 * Надсилає запит до OpenAI-сумісного /chat/completions зі стрімінгом.
 * Якщо провайдер не підтримує SSE, повертає звичайну JSON-відповідь.
 */
export async function streamChat({
  settings,
  messages,
  signal,
  onDelta,
}: StreamChatOptions): Promise<string> {
  const response = await fetch(chatCompletionsUrl(settings.baseUrl), {
    method: 'POST',
    headers: headersFor(settings),
    body: JSON.stringify({
      model: settings.model.trim(),
      messages,
      temperature: settings.temperature,
      max_tokens: settings.maxTokens,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/event-stream') || !response.body) {
    const data = await response.json().catch(() => null)
    const content = contentFromJson(data)
    if (!content) {
      throw new Error('Провайдер повернув порожню відповідь. Перевірте назву моделі.')
    }
    onDelta(content, content)
    return content
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  function processEvent(event: string) {
    const dataLines = event
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())

    const payload = dataLines.join('\n')
    if (!payload || payload === '[DONE]') return

    let data: {
      choices?: Array<{
        delta?: { content?: string | null }
        message?: { content?: string | null }
        text?: string
      }>
      error?: { message?: string }
    }

    try {
      data = JSON.parse(payload)
    } catch {
      // Некоректний шматок SSE інколи трапляється в окремих провайдерів —
      // не зупиняємо всю генерацію через один битий рядок.
      return
    }

    if (data.error?.message) throw new Error(data.error.message)

    const choice = data.choices?.[0]
    const delta = choice?.delta?.content ?? choice?.message?.content ?? choice?.text ?? ''
    if (typeof delta === 'string' && delta) {
      full += delta
      onDelta(full, delta)
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    buffer = buffer.replace(/\r\n/g, '\n')

    let boundary = buffer.indexOf('\n\n')
    while (boundary !== -1) {
      const event = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      processEvent(event)
      boundary = buffer.indexOf('\n\n')
    }
  }

  buffer += decoder.decode()
  if (buffer.trim()) processEvent(buffer)

  if (!full.trim()) {
    throw new Error('Модель не повернула тексту. Спробуйте іншу модель або повторіть запит.')
  }

  return full
}

/** Мінімальний запит, щоб перевірити ключ, адресу та модель. */
export async function testAiConnection(settings: AiSettings): Promise<string> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 30000)

  try {
    const response = await fetch(chatCompletionsUrl(settings.baseUrl), {
      method: 'POST',
      headers: headersFor(settings),
      body: JSON.stringify({
        model: settings.model.trim(),
        messages: [
          {
            role: 'user',
            content: 'Відповідай рівно одним словом: OK',
          },
        ],
        temperature: 0,
        max_tokens: 8,
        stream: false,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(await readErrorMessage(response))
    }

    const data = await response.json().catch(() => null)
    const content = contentFromJson(data).trim()
    if (!content) throw new Error('Відповідь порожня. Перевірте модель.')
    return content
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Час очікування вичерпано. Перевірте з’єднання або адресу API.')
    }
    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

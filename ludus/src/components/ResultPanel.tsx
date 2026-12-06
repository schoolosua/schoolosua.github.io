import { useEffect, useMemo, useRef, useState } from 'react'
import type { GeneratorForm, Material } from '../types'
import { getDifficulty, getMaterialType, getSubject, getWorkFormat } from '../presets'
import { markdownToHtml } from '../markdown'
import { useElementFullscreen } from '../useElementFullscreen'
import {
  copyText,
  downloadJson,
  downloadMarkdown,
  downloadMaterialDocx,
  printMaterial,
} from '../exportMaterial'
import QuizPlayer from './QuizPlayer'
import FlashcardPlayer from './FlashcardPlayer'
import MathText from './MathText'

interface ResultPanelProps {
  material: Material | null
  raw: string
  isStreaming: boolean
  error: string
  form: GeneratorForm
  promptText: string
  hasKey: boolean
  isSaved: boolean
  onSave: () => void
  onRegenerate: () => void
  onStop: () => void
  onClear: () => void
  onOpenSettings: () => void
  onUseExample: () => void
  onCopyPrompt: () => void
  onImport: () => void
  onToast: (text: string) => void
}

export default function ResultPanel({
  material,
  raw,
  isStreaming,
  error,
  form,
  promptText,
  hasKey,
  isSaved,
  onSave,
  onRegenerate,
  onStop,
  onClear,
  onOpenSettings,
  onUseExample,
  onCopyPrompt,
  onImport,
  onToast,
}: ResultPanelProps) {
  const [exporting, setExporting] = useState(false)
  const streamRef = useRef<HTMLPreElement>(null)
  const { ref: cardRef, isFullscreen, enter: enterFullscreen, exit: exitFullscreen, toggle: toggleFullscreen } =
    useElementFullscreen<HTMLElement>()

  // У CSS-фолбеку картка лежить у .workspace (z-index: 2), тому шапка сайту
  // перекривала б повноекранний режим. Піднімаємо контейнер над шапкою.
  useEffect(() => {
    if (!isFullscreen) return
    const workspace = cardRef.current?.closest('.workspace') as HTMLElement | null
    if (!workspace) return
    const previous = workspace.style.zIndex
    workspace.style.zIndex = '300'
    return () => {
      workspace.style.zIndex = previous
    }
  }, [cardRef, isFullscreen])

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight
    }
  }, [raw])

  const html = useMemo(() => {
    if (!material || material.mode !== 'text') return ''
    return markdownToHtml(material.raw)
  }, [material])

  const subject = getSubject(form.subject)
  const selectedType = getMaterialType(form.typeId)
  const difficulty = getDifficulty(form.difficulty)
  const workFormat = getWorkFormat(form.workFormat)

  async function handleCopy() {
    const text = material?.raw ?? promptText
    const ok = await copyText(text)
    onToast(ok ? 'Скопійовано в буфер обміну' : 'Не вдалося скопіювати — виділіть текст вручну')
  }

  async function handleDocx() {
    if (!material || exporting) return
    setExporting(true)
    try {
      await downloadMaterialDocx(material)
      onToast('Word-документ завантажено')
    } catch {
      onToast('Не вдалося сформувати Word-документ')
    } finally {
      setExporting(false)
    }
  }

  async function openChat(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer')
    const ok = await copyText(promptText)
    onToast(
      ok
        ? 'Промпт скопійовано — вставте його в чат (Ctrl+V)'
        : 'Чат відкрито. Скопіюйте промпт вручну з блоку нижче',
    )
  }

  if (isStreaming) {
    return (
      <section className="result-card">
        <div className="stream-head">
          <span className="stream-dot" aria-hidden="true" />
          <div>
            <h3>Генерую матеріал…</h3>
            <p>
              {selectedType.label} · {subject.label} · {form.grade} клас
            </p>
          </div>
        </div>
        <div className="stream-progress" aria-hidden="true">
          <span />
        </div>
        <pre className="stream-text" ref={streamRef}>
          {raw || 'Очікую перші слова від моделі…'}
        </pre>
        <div className="stream-footer">
          <span>{raw.length.toLocaleString('uk-UA')} символів отримано</span>
          <button className="btn-secondary btn-small" onClick={onStop}>
            ■ Зупинити
          </button>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="result-card">
        <div className="error-state">
          <div className="error-icon" aria-hidden="true">
            ⚠️
          </div>
          <h3>Не вдалося отримати матеріал</h3>
          <p className="error-message">{error}</p>
          <div className="finish-actions">
            <button className="btn-primary" onClick={onRegenerate}>
              ↻ Спробувати ще раз
            </button>
            <button className="btn-secondary" onClick={onOpenSettings}>
              Перевірити налаштування AI
            </button>
          </div>
          {raw && (
            <details className="raw-details">
              <summary>Показати відповідь AI</summary>
              <pre>{raw}</pre>
            </details>
          )}
          <p className="hint">
            Якщо модель повернула не-JSON для гри, спробуйте іншу модель або формат «Тест».
          </p>
        </div>
      </section>
    )
  }

  if (material) {
    return (
      <section
        ref={cardRef}
        className={isFullscreen ? 'result-card printable is-fullscreen' : 'result-card printable'}
      >
        {isFullscreen && (
          <button type="button" className="fullscreen-exit no-print" onClick={exitFullscreen}>
            ✕ Вийти з повного екрана
          </button>
        )}

        <div className="print-header print-only">
          <strong>SchoolOS · Ludus</strong>
          <span>
            {material.meta.subjectLabel} · {material.meta.grade} клас · {material.meta.topic}
          </span>
        </div>

        <div className="result-head">
          <div className="result-title">
            <span className="result-icon" aria-hidden="true">
              {getMaterialType(material.typeId).icon}
            </span>
            <div>
              <p className="eyebrow">{material.meta.typeLabel}</p>
              <h2>
                <MathText text={material.title} />
              </h2>
            </div>
          </div>
          <div className="result-meta">
            <span>{material.meta.subjectLabel}</span>
            <span>{material.meta.grade} клас</span>
            <span>{material.meta.difficultyLabel}</span>
            <span>{material.meta.duration} хв</span>
            <span>{material.meta.workFormatLabel}</span>
          </div>
        </div>

        <div className="result-toolbar no-print">
          <button className="tool-btn" onClick={handleCopy}>
            📋 Копіювати
          </button>
          {material.mode === 'text' && (
            <button className="tool-btn" onClick={() => downloadMarkdown(material)}>
              ⬇ .md
            </button>
          )}
          {material.mode !== 'text' && (
            <button className="tool-btn" onClick={() => downloadJson(material)}>
              ⬇ .json
            </button>
          )}
          <button className="tool-btn" onClick={handleDocx} disabled={exporting}>
            {exporting ? '⏳ Формую…' : '⬇ Word'}
          </button>
          <button className="tool-btn" onClick={printMaterial}>
            🖨 Друк / PDF
          </button>
          <button className="tool-btn" onClick={toggleFullscreen}>
            ⛶ На весь екран
          </button>
          <button className="tool-btn" onClick={onSave} disabled={isSaved}>
            {isSaved ? '✓ Збережено' : '♡ Зберегти'}
          </button>
          <button className="tool-btn" onClick={onRegenerate}>
            ↻ Ще варіант
          </button>
          <button className="tool-btn" onClick={onClear}>
            + Новий
          </button>
        </div>

        {material.mode === 'text' && (
          <article className="document" dangerouslySetInnerHTML={{ __html: html }} />
        )}

        {material.mode === 'quiz' && material.quiz && (
          <QuizPlayer
            quiz={material.quiz}
            gameMode={material.typeId === 'game'}
            isFullscreen={isFullscreen}
            onLaunchFullscreen={enterFullscreen}
          />
        )}

        {material.mode === 'flashcards' && material.flashcards && (
          <FlashcardPlayer
            set={material.flashcards}
            isFullscreen={isFullscreen}
            onLaunchFullscreen={enterFullscreen}
          />
        )}

        <p className="result-disclaimer">
          Матеріал створено за допомогою ШІ. Перед використанням у класі перевірте факти, відповіді
          та відповідність навчальній програмі.
        </p>

        <details className="raw-details no-print">
          <summary>Промпт і сира відповідь</summary>
          <h4>Промпт</h4>
          <pre>{material.prompt}</pre>
          <h4>Відповідь AI</h4>
          <pre>{material.raw}</pre>
        </details>
      </section>
    )
  }

  return (
    <section className="result-card result-empty">
      <div className="empty-art" aria-hidden="true">
        <span>✨</span>
        <span>🎲</span>
        <span>📝</span>
      </div>
      <h2>Тут з’явиться ваш матеріал</h2>
      <p className="empty-lead">
        Опишіть тему ліворуч — Ludus складе докладний промпт, надішле його до AI та оформить
        відповідь як документ, гру або флеш-картки.
      </p>

      <div className="empty-preview">
        <div>
          <span className="empty-preview-icon">{selectedType.icon}</span>
          <strong>{selectedType.label}</strong>
          <p>{selectedType.description}</p>
        </div>
        <div className="empty-preview-tags">
          <span>{subject.icon} {subject.label}</span>
          <span>{form.grade} клас</span>
          <span>{difficulty.label}</span>
          <span>{workFormat.label}</span>
          <span>{form.duration} хв</span>
        </div>
      </div>

      <div className="empty-actions">
        <button className="btn-primary" onClick={onUseExample}>
          Підставити приклад теми
        </button>
        {!hasKey && (
          <button className="btn-secondary" onClick={onOpenSettings}>
            🔑 Підключити AI
          </button>
        )}
        <button className="btn-secondary" onClick={onCopyPrompt}>
          Скопіювати промпт
        </button>
        <button className="btn-secondary" onClick={onImport}>
          📥 Вставити відповідь з чату
        </button>
      </div>

      {!hasKey ? (
        <div className="chat-panel">
          <p>
            <strong>Можна без API-ключа.</strong> Скопіюйте промпт і вставте його у звичайний чат
            ШІ. Отриману відповідь додайте через кнопку «Вставити відповідь з чату» — Ludus
            оформить її як документ або гру.
          </p>
          <div className="chat-buttons">
            <button onClick={() => openChat('https://chatgpt.com/')}>ChatGPT ↗</button>
            <button onClick={() => openChat('https://gemini.google.com/app')}>Gemini ↗</button>
            <button onClick={() => openChat('https://claude.ai/new')}>Claude ↗</button>
          </div>
        </div>
      ) : (
        <p className="empty-lead small">
          AI підключено. Натисніть «Згенерувати» — і матеріал з’явиться тут за кілька секунд.
        </p>
      )}

      <details className="prompt-preview">
        <summary>
          Подивитися промпт <span>{promptText.length.toLocaleString('uk-UA')} символів</span>
        </summary>
        <pre>{promptText}</pre>
      </details>
    </section>
  )
}

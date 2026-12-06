import { useEffect, useMemo, useRef, useState } from 'react'
import type { AiSettings, GeneratorForm, Material, MaterialMeta } from './types'
import {
  AI_PROVIDERS,
  defaultAiSettings,
  defaultForm,
  getDifficulty,
  getMaterialType,
  getSubject,
  getWorkFormat,
} from './presets'
import { buildPrompt } from './promptBuilder'
import { parseFlashcardSet, parseQuizSet, titleFromMarkdown } from './parseMaterial'
import { streamChat } from './aiClient'
import { copyText } from './exportMaterial'
import { useLocalStorage } from './useLocalStorage'
import GeneratorFormPanel from './components/GeneratorForm'
import ResultPanel from './components/ResultPanel'
import LibraryView from './components/LibraryView'
import SettingsDialog from './components/SettingsDialog'
import ImportDialog from './components/ImportDialog'

function makeId(): string {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function makeMeta(form: GeneratorForm): MaterialMeta {
  const subject = getSubject(form.subject)
  const type = getMaterialType(form.typeId)
  return {
    subjectId: subject.id,
    subjectLabel: subject.label,
    grade: form.grade,
    topic: form.topic.trim(),
    difficultyLabel: getDifficulty(form.difficulty).label,
    duration: form.duration,
    workFormatLabel: getWorkFormat(form.workFormat).label,
    typeLabel: type.label,
  }
}

function makeMaterial(raw: string, form: GeneratorForm, promptText: string): Material {
  const type = getMaterialType(form.typeId)
  const fallbackTitle = `${type.label}: ${form.topic.trim()}`
  const trimmed = raw.trim()
  if (!trimmed) throw new Error('Порожня відповідь.')

  const base = {
    id: makeId(),
    createdAt: new Date().toISOString(),
    typeId: form.typeId,
    mode: type.mode,
    prompt: promptText,
    raw: trimmed,
    meta: makeMeta(form),
  }

  if (type.mode === 'quiz') {
    const quiz = parseQuizSet(trimmed, fallbackTitle)
    return {
      ...base,
      title: quiz.title || fallbackTitle,
      quiz,
    }
  }

  if (type.mode === 'flashcards') {
    const flashcards = parseFlashcardSet(trimmed, fallbackTitle)
    return {
      ...base,
      title: flashcards.title || fallbackTitle,
      flashcards,
    }
  }

  return {
    ...base,
    title: titleFromMarkdown(trimmed, fallbackTitle),
  }
}

type View = 'generator' | 'library'

export default function App() {
  const [form, setForm] = useLocalStorage<GeneratorForm>('ludus-form-v1', defaultForm())
  const [ai, setAi] = useLocalStorage<AiSettings>('ludus-ai-v1', defaultAiSettings())
  const [library, setLibrary] = useLocalStorage<Material[]>('ludus-library-v1', [])

  const [view, setView] = useState<View>('generator')
  const [material, setMaterial] = useState<Material | null>(null)
  const [raw, setRaw] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  const abortRef = useRef<AbortController | null>(null)
  const workspaceRef = useRef<HTMLDivElement>(null)

  const prompt = useMemo(() => buildPrompt(form), [form])
  const providerLabel = AI_PROVIDERS.find((item) => item.id === ai.providerId)?.label ?? 'API'
  const aiReady = Boolean(
    ai.baseUrl.trim() && ai.model.trim() && (ai.apiKey.trim() || ai.providerId === 'custom'),
  )
  const aiLabel = `${providerLabel} · ${ai.model || 'модель не вказана'}`
  const isSaved = Boolean(material && library.some((item) => item.id === material.id))

  function showToast(text: string) {
    setToast({ id: Date.now(), text })
  }

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  function patchForm(patch: Partial<GeneratorForm>) {
    setForm((current) => ({ ...current, ...patch }))
  }

  function setExtra(key: keyof GeneratorForm['extras'], value: boolean) {
    setForm((current) => ({
      ...current,
      extras: { ...current.extras, [key]: value },
    }))
  }

  function scrollToWorkspace() {
    window.setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  async function handleGenerate() {
    if (!form.topic.trim()) {
      showToast('Спочатку вкажіть тему матеріалу')
      return
    }
    if (!aiReady) {
      setSettingsOpen(true)
      showToast('Підключіть AI-ключ або скористайтеся режимом без ключа')
      return
    }
    if (isStreaming) return

    const snapshot: GeneratorForm = { ...form, extras: { ...form.extras } }
    const built = buildPrompt(snapshot)
    const controller = new AbortController()
    abortRef.current = controller

    setIsStreaming(true)
    setError('')
    setRaw('')
    setMaterial(null)

    let accumulated = ''

    try {
      const full = await streamChat({
        settings: ai,
        messages: [
          { role: 'system', content: built.system },
          { role: 'user', content: built.user },
        ],
        signal: controller.signal,
        onDelta: (fullText) => {
          accumulated = fullText
          setRaw(fullText)
        },
      })

      const created = makeMaterial(full, snapshot, built.combined)
      setMaterial(created)
      setRaw('')
      showToast('Матеріал готовий — перевірте зміст перед уроком')
      scrollToWorkspace()
    } catch (caught) {
      if (caught instanceof Error && caught.name === 'AbortError') {
        setError('Генерацію зупинено. Можна запустити новий запит із тими самими параметрами.')
      } else {
        setError(caught instanceof Error ? caught.message : 'Невідома помилка генерації.')
      }
    } finally {
      setIsStreaming(false)
      abortRef.current = null
    }
  }

  function handleStop() {
    abortRef.current?.abort()
  }

  async function handleCopyPrompt() {
    const ok = await copyText(prompt.combined)
    showToast(
      ok
        ? 'Промпт скопійовано — вставте його в ChatGPT, Gemini або Claude'
        : 'Не вдалося скопіювати. Відкрийте промпт і скопіюйте вручну.',
    )
  }

  function handleImport(rawText: string) {
    try {
      const created = makeMaterial(rawText, form, prompt.combined)
      setMaterial(created)
      setError('')
      setRaw('')
      showToast('Відповідь оформлено як матеріал')
      scrollToWorkspace()
    } catch (caught) {
      setMaterial(null)
      setRaw(rawText)
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не вдалося розпізнати відповідь. Перевірте формат тексту або JSON.',
      )
    }
  }

  function handleSave() {
    if (!material) return
    if (library.some((item) => item.id === material.id)) {
      showToast('Цей матеріал уже є в бібліотеці')
      return
    }
    const next = [material, ...library].slice(0, 60)
    setLibrary(next)
    showToast(
      next.length < library.length + 1
        ? 'Матеріал збережено. Найстаріший запис прибрано, щоб не переповнити сховище.'
        : 'Матеріал збережено в бібліотеку',
    )
  }

  function handleOpenLibraryItem(item: Material) {
    setMaterial(item)
    setError('')
    setRaw('')
    setView('generator')
    scrollToWorkspace()
  }

  function handleDelete(id: string) {
    setLibrary((items) => items.filter((item) => item.id !== id))
  }

  function handleClearLibrary() {
    setLibrary([])
  }

  function handleUseExample() {
    patchForm({ topic: getSubject(form.subject).example })
    showToast('Приклад теми підставлено — можете змінити його під себе')
  }

  function handleClearResult() {
    setMaterial(null)
    setError('')
    setRaw('')
    showToast('Готово. Опишіть наступний матеріал')
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="nav">
          <a href="/" className="logo" title="На головну SchoolOS">
            <span className="logo-mark" aria-hidden="true" />
            <span>SchoolOS</span>
            <span className="logo-sep">·</span>
            <span className="logo-module">Ludus</span>
          </a>

          <nav className="topnav" aria-label="Розділи Ludus">
            <button
              className={view === 'generator' ? 'nav-tab active' : 'nav-tab'}
              onClick={() => setView('generator')}
            >
              Генератор
            </button>
            <button
              className={view === 'library' ? 'nav-tab active' : 'nav-tab'}
              onClick={() => setView('library')}
            >
              Бібліотека
              {library.length > 0 && <span className="nav-count">{library.length}</span>}
            </button>
            <button className="nav-tab" onClick={() => setSettingsOpen(true)}>
              ⚙ AI
            </button>
          </nav>

          <a href="/" className="icon-btn" title="На головну SchoolOS" aria-label="На головну SchoolOS">
            ←
          </a>
        </div>
      </header>

      {view === 'generator' && (
        <section className="hero-section">
          <span className="hero-badge">✨ AI-конструктор для вчителя</span>
          <h1>
            Уроки, вправи та ігри — <span>за одним промптом</span>
          </h1>
          <p>
            Опишіть предмет, клас і тему. Ludus складе методично грамотний промпт, надішле його
            до ШІ та перетворить відповідь на готовий документ або інтерактивну гру.
          </p>
          <div className="hero-points">
            <span>
              <strong>01</strong> Опишіть тему
            </span>
            <span>
              <strong>02</strong> Оберіть формат
            </span>
            <span>
              <strong>03</strong> Отримайте матеріал
            </span>
            <span>
              <strong>04</strong> Збережіть або надрукуйте
            </span>
          </div>
        </section>
      )}

      {view === 'generator' ? (
        <main className="workspace" ref={workspaceRef}>
          <GeneratorFormPanel
            form={form}
            promptText={prompt.combined}
            isStreaming={isStreaming}
            hasKey={aiReady}
            aiLabel={aiLabel}
            onPatch={patchForm}
            onExtras={setExtra}
            onGenerate={handleGenerate}
            onStop={handleStop}
            onCopyPrompt={handleCopyPrompt}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <ResultPanel
            material={material}
            raw={raw}
            isStreaming={isStreaming}
            error={error}
            form={form}
            promptText={prompt.combined}
            hasKey={aiReady}
            isSaved={isSaved}
            onSave={handleSave}
            onRegenerate={handleGenerate}
            onStop={handleStop}
            onClear={handleClearResult}
            onOpenSettings={() => setSettingsOpen(true)}
            onUseExample={handleUseExample}
            onCopyPrompt={handleCopyPrompt}
            onImport={() => setImportOpen(true)}
            onToast={showToast}
          />
        </main>
      ) : (
        <main className="workspace library-workspace">
          <LibraryView
            items={library}
            onOpen={handleOpenLibraryItem}
            onDelete={handleDelete}
            onClear={handleClearLibrary}
            onToast={showToast}
            onGoGenerator={() => setView('generator')}
          />
        </main>
      )}

      <footer className="app-footer">
        <span>© 2026 SchoolOS · Ludus</span>
        <a href="/">На головну</a>
        <a href="mailto:schoolosua@gmail.com">schoolosua@gmail.com</a>
        <span className="footer-note">Матеріали ШІ потребують перевірки вчителем</span>
      </footer>

      <SettingsDialog
        open={settingsOpen}
        settings={ai}
        onClose={() => setSettingsOpen(false)}
        onSave={setAi}
        onToast={showToast}
      />

      <ImportDialog
        open={importOpen}
        form={form}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      {toast && (
        <div className="toast" role="status" key={toast.id}>
          {toast.text}
        </div>
      )}
    </div>
  )
}

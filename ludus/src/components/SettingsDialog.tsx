import { useEffect, useState } from 'react'
import type { AiSettings } from '../types'
import { AI_PROVIDERS } from '../presets'
import { testAiConnection } from '../aiClient'

interface SettingsDialogProps {
  open: boolean
  settings: AiSettings
  onClose: () => void
  onSave: (settings: AiSettings) => void
  onToast: (text: string) => void
}

export default function SettingsDialog({
  open,
  settings,
  onClose,
  onSave,
  onToast,
}: SettingsDialogProps) {
  const [draft, setDraft] = useState<AiSettings>(settings)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (open) {
      setDraft(settings)
      setShowKey(false)
      setTestResult(null)
    }
  }, [open, settings])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const provider = AI_PROVIDERS.find((item) => item.id === draft.providerId) ?? AI_PROVIDERS[0]

  function patch(patchValue: Partial<AiSettings>) {
    setDraft((value) => ({ ...value, ...patchValue }))
    setTestResult(null)
  }

  function changeProvider(providerId: string) {
    const preset = AI_PROVIDERS.find((item) => item.id === providerId) ?? AI_PROVIDERS[0]
    setDraft((value) => ({
      ...value,
      providerId,
      baseUrl: preset.baseUrl,
      model: preset.model,
    }))
    setTestResult(null)
  }

  async function handleTest() {
    if (!draft.baseUrl.trim() || !draft.model.trim()) {
      setTestResult({ ok: false, text: 'Заповніть адресу API та назву моделі.' })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const reply = await testAiConnection(draft)
      setTestResult({ ok: true, text: `Підключення працює. Модель відповіла: «${reply}»` })
    } catch (error) {
      setTestResult({
        ok: false,
        text: error instanceof Error ? error.message : 'Невідома помилка підключення.',
      })
    } finally {
      setTesting(false)
    }
  }

  function handleSave() {
    if (!draft.baseUrl.trim() || !draft.model.trim()) {
      setTestResult({ ok: false, text: 'Адреса API та назва моделі обов’язкові.' })
      return
    }
    onSave({
      ...draft,
      baseUrl: draft.baseUrl.trim().replace(/\/+$/, ''),
      model: draft.model.trim(),
      apiKey: draft.apiKey.trim(),
    })
    onToast(draft.apiKey.trim() ? 'Налаштування AI збережено' : 'Налаштування збережено, але ключ порожній')
    onClose()
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">З’єднання з ШІ</p>
            <h2 id="settings-title">Налаштування AI</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Закрити">
            ✕
          </button>
        </div>

        <p className="modal-intro">
          Ludus працює з будь-яким OpenAI-сумісним API. Ключ зберігається лише у вашому браузері
          (localStorage) і надсилається напряму обраному провайдеру — сервера SchoolOS тут немає.
        </p>

        <div className="settings-grid">
          <label className="field">
            <span>Провайдер</span>
            <select value={draft.providerId} onChange={(event) => changeProvider(event.target.value)}>
              {AI_PROVIDERS.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Модель</span>
            <input
              type="text"
              value={draft.model}
              placeholder="Наприклад: gpt-4o-mini"
              onChange={(event) => patch({ model: event.target.value })}
              autoComplete="off"
            />
          </label>
        </div>

        {provider.note && (
          <p className="provider-note">
            {provider.note}
            {provider.keyUrl && (
              <>
                {' '}
                <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer">
                  Отримати ключ ↗
                </a>
              </>
            )}
          </p>
        )}

        <label className="field">
          <span>Базова адреса API</span>
          <input
            type="url"
            value={draft.baseUrl}
            placeholder="https://api.openai.com/v1"
            onChange={(event) => patch({ baseUrl: event.target.value })}
            autoComplete="off"
          />
          <p className="field-hint">Ludus додасть /chat/completions автоматично.</p>
        </label>

        <label className="field">
          <span>API-ключ</span>
          <div className="key-row">
            <input
              type={showKey ? 'text' : 'password'}
              value={draft.apiKey}
              placeholder="sk-…"
              onChange={(event) => patch({ apiKey: event.target.value })}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="btn-secondary btn-small" onClick={() => setShowKey((value) => !value)}>
              {showKey ? 'Сховати' : 'Показати'}
            </button>
          </div>
        </label>

        <div className="settings-grid">
          <label className="field">
            <span>Температура: {draft.temperature.toFixed(1)}</span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={draft.temperature}
              onChange={(event) => patch({ temperature: Number(event.target.value) })}
            />
            <p className="field-hint">Нижча — стабільніше, вища — креативніше.</p>
          </label>

          <label className="field">
            <span>Максимум токенів</span>
            <input
              type="number"
              min={300}
              max={12000}
              step={100}
              value={draft.maxTokens}
              onChange={(event) => patch({ maxTokens: Number(event.target.value) })}
            />
            <p className="field-hint">Для тестів і карток достатньо 1500–3000.</p>
          </label>
        </div>

        {testResult && (
          <p className={testResult.ok ? 'test-result ok' : 'test-result fail'}>
            {testResult.ok ? '✅ ' : '⚠️ '}
            {testResult.text}
          </p>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={handleTest} disabled={testing}>
            {testing ? '⏳ Перевіряю…' : 'Перевірити підключення'}
          </button>
          <button
            className="btn-ghost btn-small danger"
            onClick={() => {
              patch({ apiKey: '' })
              onToast('Ключ очищено в цій формі — натисніть «Зберегти»')
            }}
          >
            Очистити ключ
          </button>
          <span className="modal-spacer" />
          <button className="btn-secondary" onClick={onClose}>
            Скасувати
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Зберегти
          </button>
        </div>

        <div className="settings-help">
          <strong>Немає API-ключа?</strong> Це не проблема: закрийте вікно, натисніть
          «Скопіювати промпт» і вставте його у ChatGPT, Gemini або Claude. Для швидкого старту
          можна створити безкоштовний ключ{' '}
          <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">
            Groq
          </a>
          .
        </div>
      </div>
    </div>
  )
}

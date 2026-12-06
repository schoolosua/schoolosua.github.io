import { useEffect, useState } from 'react'
import type { GeneratorForm } from '../types'
import { getMaterialType } from '../presets'

interface ImportDialogProps {
  open: boolean
  form: GeneratorForm
  onClose: () => void
  onImport: (raw: string) => void
}

export default function ImportDialog({ open, form, onClose, onImport }: ImportDialogProps) {
  const [text, setText] = useState('')
  const type = getMaterialType(form.typeId)
  const isJson = type.mode !== 'text'

  useEffect(() => {
    if (open) setText('')
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">Режим без API-ключа</p>
            <h2 id="import-title">Вставити відповідь із чату</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Закрити">
            ✕
          </button>
        </div>

        <p className="modal-intro">
          Надішліть скопійований промпт у ChatGPT, Gemini, Claude або інший чат. Потім вставте сюди
          повну відповідь — Ludus оформить її як {type.label.toLowerCase()}
          {isJson ? ' і перевірить JSON для гри' : ' у вигляді документа'}.
        </p>

        <label className="field">
          <span>Відповідь ШІ</span>
          <textarea
            rows={14}
            value={text}
            placeholder={
              isJson
                ? 'Вставте сюди JSON, який повернув чат…'
                : 'Вставте сюди текст матеріалу (Markdown або звичайний текст)…'
            }
            onChange={(event) => setText(event.target.value)}
          />
        </label>

        <p className="field-hint">
          {isJson
            ? 'Для ігор і карток потрібен валідний JSON. Якщо чат додав ```json — це не страшно, Ludus його розпізнає.'
            : 'Якщо чат додав зайві вступи на кшталт «Ось матеріал», їх можна залишити — вони стануть частиною документа.'}
        </p>

        <div className="modal-actions">
          <span className="modal-spacer" />
          <button className="btn-secondary" onClick={onClose}>
            Скасувати
          </button>
          <button
            className="btn-primary"
            disabled={!text.trim()}
            onClick={() => {
              onImport(text.trim())
              onClose()
            }}
          >
            Оформити матеріал
          </button>
        </div>
      </div>
    </div>
  )
}

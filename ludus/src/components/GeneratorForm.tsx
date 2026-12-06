import type { ExtraKey, GeneratorForm } from '../types'
import {
  DIFFICULTIES,
  DURATIONS,
  EXTRAS,
  GRADES,
  MATERIAL_TYPES,
  SUBJECTS,
  WORK_FORMATS,
  getMaterialType,
  getSubject,
} from '../presets'

interface GeneratorFormProps {
  form: GeneratorForm
  promptText: string
  isStreaming: boolean
  hasKey: boolean
  aiLabel: string
  onPatch: (patch: Partial<GeneratorForm>) => void
  onExtras: (key: ExtraKey, value: boolean) => void
  onGenerate: () => void
  onStop: () => void
  onCopyPrompt: () => void
  onOpenSettings: () => void
}

export default function GeneratorFormPanel({
  form,
  promptText,
  isStreaming,
  hasKey,
  aiLabel,
  onPatch,
  onExtras,
  onGenerate,
  onStop,
  onCopyPrompt,
  onOpenSettings,
}: GeneratorFormProps) {
  const subject = getSubject(form.subject)
  const selectedType = getMaterialType(form.typeId)

  return (
    <form
      className="builder-card"
      onSubmit={(event) => {
        event.preventDefault()
        onGenerate()
      }}
    >
      <div className="builder-head">
        <div>
          <p className="eyebrow">Крок 1</p>
          <h2>Опишіть матеріал</h2>
        </div>
        <span className="builder-count">10 форматів</span>
      </div>

      <div className="field-row two">
        <label className="field">
          <span>Предмет</span>
          <select value={form.subject} onChange={(event) => onPatch({ subject: event.target.value })}>
            {SUBJECTS.map((item) => (
              <option value={item.id} key={item.id}>
                {item.icon} {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Клас</span>
          <select
            value={form.grade}
            onChange={(event) => onPatch({ grade: Number(event.target.value) })}
          >
            {GRADES.map((grade) => (
              <option value={grade} key={grade}>
                {grade} клас
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Тема</span>
        <input
          type="text"
          value={form.topic}
          placeholder={`Наприклад: ${subject.example}`}
          onChange={(event) => onPatch({ topic: event.target.value })}
          autoComplete="off"
        />
        <button type="button" className="field-link" onClick={() => onPatch({ topic: subject.example })}>
          Підставити приклад
        </button>
      </label>

      <div className="field">
        <span>Формат матеріалу</span>
        <div className="type-grid">
          {MATERIAL_TYPES.map((type) => (
            <button
              type="button"
              key={type.id}
              className={form.typeId === type.id ? 'type-card active' : 'type-card'}
              title={type.description}
              onClick={() =>
                onPatch({
                  typeId: type.id,
                  count: type.defaultCount ?? form.count,
                })
              }
            >
              <span className="type-card-icon" aria-hidden="true">
                {type.icon}
              </span>
              <span className="type-card-label">{type.label}</span>
              {type.mode !== 'text' && <span className="type-card-play">гра</span>}
            </button>
          ))}
        </div>
        <p className="field-hint">{selectedType.description}</p>
      </div>

      <div className="field-row three">
        <label className="field">
          <span>Складність</span>
          <select
            value={form.difficulty}
            onChange={(event) => onPatch({ difficulty: event.target.value as GeneratorForm['difficulty'] })}
          >
            {DIFFICULTIES.map((item) => (
              <option value={item.id} key={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Тривалість</span>
          <select
            value={form.duration}
            onChange={(event) => onPatch({ duration: Number(event.target.value) })}
          >
            {DURATIONS.map((duration) => (
              <option value={duration} key={duration}>
                {duration} хв
              </option>
            ))}
          </select>
        </label>

        {selectedType.countable && selectedType.countLabel ? (
          <label className="field">
            <span>Кількість ({selectedType.countLabel})</span>
            <input
              type="number"
              min={1}
              max={50}
              value={form.count}
              onChange={(event) =>
                onPatch({ count: Math.min(50, Math.max(1, Number(event.target.value) || 1)) })
              }
            />
          </label>
        ) : (
          <div className="field field-placeholder" aria-hidden="true">
            <span>Обсяг</span>
            <p>За структурою</p>
          </div>
        )}
      </div>

      <div className="field">
        <span>Форма роботи</span>
        <div className="chip-row">
          {WORK_FORMATS.map((format) => (
            <button
              type="button"
              key={format.id}
              className={form.workFormat === format.id ? 'chip active' : 'chip'}
              onClick={() => onPatch({ workFormat: format.id })}
            >
              {format.icon} {format.label}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Освітні цілі <em>необов’язково</em></span>
        <textarea
          rows={2}
          value={form.goals}
          placeholder="Наприклад: навчити розпізнавати дроби на практиці, розвинути вміння працювати в парі"
          onChange={(event) => onPatch({ goals: event.target.value })}
        />
      </label>

      <div className="field">
        <span>Додати до матеріалу</span>
        <div className="extras-grid">
          {EXTRAS.map((extra) => (
            <label
              className={form.extras[extra.key] ? 'extra-chip active' : 'extra-chip'}
              key={extra.key}
              title={extra.description}
            >
              <input
                type="checkbox"
                checked={form.extras[extra.key]}
                onChange={(event) => onExtras(extra.key, event.target.checked)}
              />
              <span>
                {extra.icon} {extra.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Додаткові вимоги <em>необов’язково</em></span>
        <textarea
          rows={2}
          value={form.extraRequirements}
          placeholder="Наприклад: без складних обчислень, додати завдання для учнів з ООП, використати таблицю"
          onChange={(event) => onPatch({ extraRequirements: event.target.value })}
        />
      </label>

      <div className="ai-status-row">
        <span className={hasKey ? 'status-dot on' : 'status-dot'} aria-hidden="true" />
        <span className="ai-status-text">{hasKey ? `AI: ${aiLabel}` : 'AI ще не підключено'}</span>
        <button type="button" className="link-btn" onClick={onOpenSettings}>
          {hasKey ? 'Змінити' : 'Підключити'}
        </button>
      </div>

      <div className="form-actions">
        {isStreaming ? (
          <button type="button" className="btn-secondary btn-stop" onClick={onStop}>
            ■ Зупинити генерацію
          </button>
        ) : (
          <button type="submit" className="btn-primary btn-generate" disabled={!form.topic.trim()}>
            ✨ Згенерувати
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onCopyPrompt}>
          Скопіювати промпт
        </button>
      </div>

      {!form.topic.trim() && <p className="form-warning">Вкажіть тему — без неї ШІ не знатиме, що саме створювати.</p>}

      <details className="prompt-preview">
        <summary>
          Переглянути промпт <span>{promptText.length.toLocaleString('uk-UA')} символів</span>
        </summary>
        <pre>{promptText}</pre>
        <button type="button" className="btn-secondary btn-small" onClick={onCopyPrompt}>
          Скопіювати цей промпт
        </button>
      </details>

      <p className="privacy-note">
        🔐 API-ключ зберігається лише у цьому браузері та надсилається напряму обраному провайдеру.
      </p>
    </form>
  )
}

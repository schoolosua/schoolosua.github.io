import { useMemo, useState } from 'react'
import type { Material } from '../types'
import { MATERIAL_TYPES, getMaterialType } from '../presets'
import { downloadMaterialDocx } from '../exportMaterial'
import MathText from './MathText'

interface LibraryViewProps {
  items: Material[]
  onOpen: (item: Material) => void
  onDelete: (id: string) => void
  onClear: () => void
  onToast: (text: string) => void
  onGoGenerator: () => void
}

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function LibraryView({
  items,
  onOpen,
  onDelete,
  onClear,
  onToast,
  onGoGenerator,
}: LibraryViewProps) {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.typeId !== typeFilter) return false
      if (!search) return true
      const haystack = [
        item.title,
        item.meta.topic,
        item.meta.subjectLabel,
        item.meta.typeLabel,
        String(item.meta.grade),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(search)
    })
  }, [items, query, typeFilter])

  async function handleDocx(item: Material) {
    try {
      await downloadMaterialDocx(item)
      onToast('Word-документ завантажено')
    } catch {
      onToast('Не вдалося сформувати Word-документ')
    }
  }

  function handleDelete(item: Material) {
    if (window.confirm(`Видалити «${item.title}» з бібліотеки?`)) {
      onDelete(item.id)
      onToast('Матеріал видалено')
    }
  }

  function handleClear() {
    if (window.confirm('Видалити всі збережені матеріали? Цю дію не можна скасувати.')) {
      onClear()
      onToast('Бібліотеку очищено')
    }
  }

  return (
    <div className="library-view">
      <div className="library-head">
        <div>
          <p className="eyebrow">Збережене у цьому браузері</p>
          <h2>Бібліотека матеріалів</h2>
          <p className="library-sub">
            {items.length
              ? `${items.length} матеріалів · доступні без інтернету, доки не очистите дані браузера`
              : 'Тут зберігатимуться створені матеріали, щоб повернутися до них пізніше.'}
          </p>
        </div>
        <div className="library-head-actions">
          <button className="btn-primary" onClick={onGoGenerator}>
            + Створити матеріал
          </button>
          {items.length > 0 && (
            <button className="btn-secondary btn-small" onClick={handleClear}>
              Очистити все
            </button>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="library-controls">
          <input
            type="search"
            value={query}
            placeholder="Пошук за темою, назвою або предметом…"
            onChange={(event) => setQuery(event.target.value)}
          />
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">Усі формати</option>
            {MATERIAL_TYPES.map((type) => (
              <option value={type.id} key={type.id}>
                {type.icon} {type.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {items.length === 0 ? (
        <div className="library-empty">
          <div className="empty-art" aria-hidden="true">
            <span>📚</span>
            <span>✨</span>
          </div>
          <h3>Бібліотека поки порожня</h3>
          <p>Згенеруйте перший матеріал і натисніть «Зберегти» — він з’явиться тут.</p>
          <button className="btn-primary" onClick={onGoGenerator}>
            Перейти до генератора
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="library-empty">
          <h3>Нічого не знайдено</h3>
          <p>Спробуйте інший запит або скиньте фільтр формату.</p>
          <button
            className="btn-secondary"
            onClick={() => {
              setQuery('')
              setTypeFilter('all')
            }}
          >
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="library-grid">
          {filtered.map((item) => {
            const type = getMaterialType(item.typeId)
            return (
              <article className="library-card" key={item.id}>
                <div className="library-card-top">
                  <span className="library-icon" aria-hidden="true">
                    {type.icon}
                  </span>
                  <div className="library-card-title">
                    <span className="eyebrow">{type.label}</span>
                    <h3>
                      <MathText text={item.title} />
                    </h3>
                  </div>
                  {item.mode !== 'text' && <span className="play-badge">гра</span>}
                </div>

                <p className="library-topic">
                  {item.meta.subjectLabel} · {item.meta.grade} клас
                  {item.meta.topic ? (
                    <>
                      {' · '}
                      <MathText text={item.meta.topic} />
                    </>
                  ) : null}
                </p>

                <div className="library-tags">
                  <span>{item.meta.difficultyLabel}</span>
                  <span>{item.meta.duration} хв</span>
                  <span>{formatDate(item.createdAt)}</span>
                </div>

                <div className="library-actions">
                  <button className="btn-primary btn-small" onClick={() => onOpen(item)}>
                    Відкрити
                  </button>
                  <button className="btn-secondary btn-small" onClick={() => handleDocx(item)}>
                    Word
                  </button>
                  <button className="btn-ghost btn-small danger" onClick={() => handleDelete(item)}>
                    Видалити
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

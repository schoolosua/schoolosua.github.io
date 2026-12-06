import { useState } from 'react'
import type { FlashcardSet } from '../types'
import MathText from './MathText'

interface FlashcardPlayerProps {
  set: FlashcardSet
  isFullscreen?: boolean
  onLaunchFullscreen?: () => void | Promise<void>
}

type Phase = 'intro' | 'playing' | 'finished'

function shuffleNumbers(values: number[]): number[] {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const random = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[random]] = [result[random], result[index]]
  }
  return result
}

export default function FlashcardPlayer({
  set,
  isFullscreen = false,
  onLaunchFullscreen,
}: FlashcardPlayerProps) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [deck, setDeck] = useState<number[]>(() => set.cards.map((_, index) => index))
  const [position, setPosition] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [hintOpen, setHintOpen] = useState(false)
  const [known, setKnown] = useState<number[]>([])
  const [review, setReview] = useState<number[]>([])

  const cardIndex = deck[position]
  const card = set.cards[cardIndex]

  function start(order?: number[]) {
    setDeck(order ?? set.cards.map((_, index) => index))
    setPosition(0)
    setFlipped(false)
    setHintOpen(false)
    setKnown([])
    setReview([])
    setPhase('playing')
  }

  function advance(isKnown: boolean) {
    if (!card) return
    if (isKnown) setKnown((values) => [...values, cardIndex])
    else setReview((values) => [...values, cardIndex])

    if (position + 1 >= deck.length) {
      setPhase('finished')
      return
    }
    setPosition((value) => value + 1)
    setFlipped(false)
    setHintOpen(false)
  }

  function reshuffleRemaining() {
    const remaining = shuffleNumbers(deck.slice(position))
    setDeck([...deck.slice(0, position), ...remaining])
    setFlipped(false)
    setHintOpen(false)
  }

  if (phase === 'intro') {
    return (
      <div className="quiz-intro">
        <div className="quiz-intro-icon" aria-hidden="true">
          🃏
        </div>
        <h3>
          <MathText text={set.title} />
        </h3>
        {set.description && (
          <p className="quiz-description">
            <MathText text={set.description} />
          </p>
        )}
        <div className="quiz-stats">
          <div>
            <strong>{set.cards.length}</strong>
            <span>карток</span>
          </div>
          <div>
            <strong>2 боки</strong>
            <span>питання → відповідь</span>
          </div>
          <div>
            <strong>∞</strong>
            <span>повторень</span>
          </div>
        </div>
        <div className="finish-actions">
          <button className="btn-primary" onClick={() => start()}>
            ▶ Почати повторення
          </button>
          <button className="btn-secondary" onClick={() => start(shuffleNumbers(set.cards.map((_, index) => index)))}>
            🔀 Перемішати
          </button>
          {!isFullscreen && onLaunchFullscreen && (
            <button
              className="btn-secondary"
              onClick={() => {
                void onLaunchFullscreen()
                start()
              }}
            >
              ⛶ На весь екран
            </button>
          )}
        </div>
        <p className="quiz-note">Картки згенеровані ШІ. Перевірте точність визначень перед уроком.</p>
      </div>
    )
  }

  if (phase === 'finished') {
    const knownCount = known.length
    const reviewCount = review.length
    return (
      <div className="quiz-finish">
        <div className="quiz-intro-icon" aria-hidden="true">
          {reviewCount ? '📚' : '🌟'}
        </div>
        <h3>{reviewCount ? 'Є що повторити' : 'Усі картки засвоєно!'}</h3>
        <p>
          Знаю: {knownCount} · Ще вчу: {reviewCount}
        </p>
        <div className="finish-actions">
          {reviewCount > 0 && (
            <button className="btn-primary" onClick={() => start([...review])}>
              ↻ Повторити невідомі ({reviewCount})
            </button>
          )}
          <button className="btn-secondary" onClick={() => start()}>
            Почати спочатку
          </button>
        </div>
      </div>
    )
  }

  if (!card) {
    return <p className="hint">Не вдалося показати картку. Спробуйте перезапустити набір.</p>
  }

  const progress = deck.length ? (position / deck.length) * 100 : 0

  return (
    <div className="flashcard-player">
      <div className="quiz-top">
        <span className="quiz-counter">
          Картка {position + 1} / {deck.length}
        </span>
        <div className="quiz-top-right">
          <button className="icon-btn" title="Перемішати решту" onClick={reshuffleRemaining}>
            🔀
          </button>
          {!isFullscreen && onLaunchFullscreen && (
            <button
              type="button"
              className="icon-btn"
              title="На весь екран"
              aria-label="На весь екран"
              onClick={() => void onLaunchFullscreen()}
            >
              ⛶
            </button>
          )}
        </div>
      </div>

      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <button
        type="button"
        className={flipped ? 'flashcard flipped' : 'flashcard'}
        onClick={() => setFlipped((value) => !value)}
        aria-label={flipped ? 'Показати питання' : 'Показати відповідь'}
      >
        <span className="flashcard-inner">
          <span className="flashcard-face flashcard-front">
            <span className="flashcard-label">Питання / термін</span>
            <span className="flashcard-text">
              <MathText text={card.front} />
            </span>
            <span className="flashcard-hint-note">Натисніть, щоб перевернути</span>
          </span>
          <span className="flashcard-face flashcard-back">
            <span className="flashcard-label">Відповідь</span>
            <span className="flashcard-text">
              <MathText text={card.back} />
            </span>
            <span className="flashcard-hint-note">Натисніть, щоб повернутися</span>
          </span>
        </span>
      </button>

      {card.hint && (
        <div className="flashcard-hint">
          {hintOpen ? (
            <p>
              💡 <MathText text={card.hint} />
            </p>
          ) : (
            <button className="link-btn" onClick={() => setHintOpen(true)}>
              Показати підказку
            </button>
          )}
        </div>
      )}

      <div className="flashcard-actions">
        {flipped ? (
          <>
            <button className="btn-secondary btn-again" onClick={() => advance(false)}>
              Ще вчу
            </button>
            <button className="btn-primary" onClick={() => advance(true)}>
              Знаю ✓
            </button>
          </>
        ) : (
          <button className="btn-secondary" onClick={() => setFlipped(true)}>
            Показати відповідь
          </button>
        )}
      </div>
    </div>
  )
}

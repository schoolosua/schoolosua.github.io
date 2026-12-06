import { useEffect, useMemo, useState } from 'react'
import type { QuizSet } from '../types'
import MathText from './MathText'

interface QuizPlayerProps {
  quiz: QuizSet
  gameMode: boolean
  isFullscreen?: boolean
  onLaunchFullscreen?: () => void | Promise<void>
}

type Phase = 'intro' | 'playing' | 'finished'

export default function QuizPlayer({
  quiz,
  gameMode,
  isFullscreen = false,
  onLaunchFullscreen,
}: QuizPlayerProps) {
  const total = quiz.questions.length
  const timePerQuestion = gameMode ? quiz.timePerQuestion ?? 30 : 0

  const [phase, setPhase] = useState<Phase>('intro')
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [timeLeft, setTimeLeft] = useState(timePerQuestion)
  const [showReview, setShowReview] = useState(false)

  const question = quiz.questions[index]
  const correctCount = useMemo(
    () => answers.filter((answer, answerIndex) => answer === quiz.questions[answerIndex]?.correctIndex).length,
    [answers, quiz.questions],
  )

  function start() {
    setPhase('playing')
    setIndex(0)
    setSelected(null)
    setChecked(false)
    setAnswers([])
    setScore(0)
    setStreak(0)
    setBestStreak(0)
    setShowReview(false)
    setTimeLeft(timePerQuestion)
  }

  function submitAnswer(option: number | null) {
    if (checked) return
    const current = quiz.questions[index]
    if (!current) return
    const isCorrect = option !== null && option === current.correctIndex
    const bonus = isCorrect && gameMode ? Math.max(0, Math.round(timeLeft / 5)) : 0

    setSelected(option)
    setChecked(true)
    setAnswers((previous) => {
      const next = [...previous]
      next[index] = option
      return next
    })

    if (isCorrect) {
      setScore((value) => value + 10 + bonus)
      const nextStreak = streak + 1
      setStreak(nextStreak)
      setBestStreak((value) => Math.max(value, nextStreak))
    } else {
      setStreak(0)
    }
  }

  // Таймер на питання в ігровому режимі.
  useEffect(() => {
    if (phase !== 'playing' || checked || !timePerQuestion) return
    if (timeLeft <= 0) {
      submitAnswer(null)
      return
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((value) => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, checked, timeLeft, index, timePerQuestion])

  function goNext() {
    if (!checked) return
    if (index + 1 >= total) {
      setPhase('finished')
      return
    }
    setIndex((value) => value + 1)
    setSelected(null)
    setChecked(false)
    setTimeLeft(timePerQuestion)
  }

  if (phase === 'intro') {
    return (
      <div className="quiz-intro">
        <div className="quiz-intro-icon" aria-hidden="true">
          {gameMode ? '🎮' : '✅'}
        </div>
        <h3>
          <MathText text={quiz.title} />
        </h3>
        {quiz.description && (
          <p className="quiz-description">
            <MathText text={quiz.description} />
          </p>
        )}
        <div className="quiz-stats">
          <div>
            <strong>{total}</strong>
            <span>питань</span>
          </div>
          <div>
            <strong>{gameMode && timePerQuestion ? `${timePerQuestion} с` : '—'}</strong>
            <span>на питання</span>
          </div>
          <div>
            <strong>{gameMode ? '10+' : '10'}</strong>
            <span>балів за відповідь</span>
          </div>
        </div>
        <div className="quiz-start-actions">
          <button className="btn-primary" onClick={start}>
            {gameMode ? '▶ Почати гру' : '▶ Почати тест'}
          </button>
          {!isFullscreen && onLaunchFullscreen && (
            <button
              className="btn-secondary"
              onClick={() => {
                void onLaunchFullscreen()
                start()
              }}
            >
              ⛶ Запустити на весь екран
            </button>
          )}
        </div>
        <p className="quiz-note">
          Питання згенеровані ШІ. Перед використанням у класі перевірте зміст і правильні відповіді.
        </p>
      </div>
    )
  }

  if (phase === 'finished') {
    const percent = total ? Math.round((correctCount / total) * 100) : 0
    const message =
      percent >= 90
        ? 'Блискуче! Тему засвоєно на відмінно.'
        : percent >= 70
          ? 'Гарний результат! Ще трохи практики — і буде відмінно.'
          : percent >= 50
            ? 'Непоганий старт. Варто повторити кілька ключових моментів.'
            : 'Є над чим попрацювати. Перегляньте пояснення та спробуйте ще раз.'

    return (
      <div className="quiz-finish">
        <div className="finish-ring" style={{ ['--percent' as string]: `${percent}%` }}>
          <span>{percent}%</span>
        </div>
        <h3>{percent >= 70 ? 'Чудова робота!' : 'Результат готовий'}</h3>
        <p>{message}</p>
        <div className="finish-stats">
          <div>
            <strong>
              {correctCount}/{total}
            </strong>
            <span>правильних</span>
          </div>
          <div>
            <strong>{score}</strong>
            <span>балів</span>
          </div>
          <div>
            <strong>{bestStreak}</strong>
            <span>серія</span>
          </div>
        </div>
        <div className="finish-actions">
          <button className="btn-primary" onClick={start}>
            ↻ {gameMode ? 'Грати знову' : 'Пройти ще раз'}
          </button>
          <button className="btn-secondary" onClick={() => setShowReview((value) => !value)}>
            {showReview ? 'Сховати розбір' : 'Переглянути розбір'}
          </button>
        </div>

        {showReview && (
          <div className="quiz-review">
            {quiz.questions.map((item, itemIndex) => {
              const answer = answers[itemIndex]
              const isCorrect = answer === item.correctIndex
              return (
                <div
                  className={isCorrect ? 'review-item correct' : 'review-item wrong'}
                  key={`${item.question}-${itemIndex}`}
                >
                  <p className="review-question">
                    <span>{itemIndex + 1}.</span> <MathText text={item.question} />
                  </p>
                  <p className="review-answer">
                    Ваша відповідь:{' '}
                    <strong>
                      {answer === null || answer === undefined ? (
                        'немає (час вийшов)'
                      ) : (
                        <MathText text={item.options[answer]} />
                      )}
                    </strong>
                  </p>
                  {!isCorrect && (
                    <p className="review-answer">
                      Правильно:{' '}
                      <strong>
                        <MathText text={item.options[item.correctIndex]} />
                      </strong>
                    </p>
                  )}
                  {item.explanation && (
                    <p className="review-explanation">
                      <MathText text={item.explanation} />
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const progress = total ? ((checked ? index + 1 : index) / total) * 100 : 0

  return (
    <div className="quiz-playing">
      <div className="quiz-top">
        <span className="quiz-counter">
          Питання {index + 1} / {total}
        </span>
        <div className="quiz-top-right">
          {gameMode && timePerQuestion > 0 && (
            <span className={timeLeft <= 5 ? 'quiz-timer danger' : 'quiz-timer'}>⏱ {timeLeft} с</span>
          )}
          <span className="quiz-score">{score} балів</span>
          {streak > 1 && <span className="quiz-streak">🔥 {streak}</span>}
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

      <h3 className="quiz-question">
        <MathText text={question.question} />
      </h3>

      <div className="quiz-options">
        {question.options.map((option, optionIndex) => {
          let className = 'quiz-option'
          if (checked) {
            if (optionIndex === question.correctIndex) className += ' correct'
            else if (optionIndex === selected) className += ' wrong'
          } else if (optionIndex === selected) {
            className += ' selected'
          }

          return (
            <button
              type="button"
              className={className}
              key={`${option}-${optionIndex}`}
              disabled={checked}
              onClick={() => setSelected(optionIndex)}
            >
              <span className="option-letter">{String.fromCharCode(1040 + optionIndex)}</span>
              <span>
                <MathText text={option} />
              </span>
            </button>
          )
        })}
      </div>

      {checked && (
        <div className={selected === question.correctIndex ? 'quiz-feedback correct' : 'quiz-feedback wrong'}>
          <strong>
            {selected === question.correctIndex ? '✅ Правильно!' : '❌ Не зовсім.'}
          </strong>
          {selected !== question.correctIndex && (
            <span>
              {' '}
              Правильна відповідь: <MathText text={question.options[question.correctIndex]} />.
            </span>
          )}
          {question.explanation && (
            <p>
              <MathText text={question.explanation} />
            </p>
          )}
        </div>
      )}

      <div className="quiz-actions">
        {!checked ? (
          <button className="btn-primary" disabled={selected === null} onClick={() => submitAnswer(selected)}>
            Перевірити відповідь
          </button>
        ) : (
          <button className="btn-primary" onClick={goNext}>
            {index + 1 >= total ? 'Завершити' : 'Далі →'}
          </button>
        )}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { AnswerRecord, QuizSession, Taxonomy } from '../lib/types'
import { subjectName, topicName } from '../lib/bank'
import { simulatorFor } from '../lib/simulatorLinks'
import { issueHref } from '../lib/issues'
import { useCountdown } from '../lib/useCountdown'
import { TimerRing } from '../components/Rings'

function clock(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function Quiz({
  session,
  taxonomy,
  onAnswer,
  onNext,
  onExit,
}: {
  session: QuizSession
  taxonomy: Taxonomy
  onAnswer: (record: AnswerRecord) => void
  onNext: () => void
  onExit: () => void
}) {
  const question = session.questions[session.index]
  const record = session.answers[session.index]
  const answered = Boolean(record)
  const isLast = session.index + 1 >= session.questions.length
  const [selected, setSelected] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const cardRef = useRef<HTMLDivElement>(null)
  const selectedRef = useRef<string | null>(null)
  const announcedRef = useRef('')

  const left = useCountdown(session.limitMs, question.id, !answered)

  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  useEffect(() => {
    setSelected(null)
    announcedRef.current = ''
    setAnnouncement('')
    cardRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [question.id])

  useEffect(() => {
    if (answered) return
    if (left <= 10000 && announcedRef.current !== '10') {
      announcedRef.current = '10'
      setAnnouncement('10 seconds remaining')
    } else if (left <= 30000 && announcedRef.current === '') {
      announcedRef.current = '30'
      setAnnouncement('30 seconds remaining')
    }
  }, [left, answered])

  useEffect(() => {
    if (answered || left > 0) return
    const chosen = selectedRef.current
    setAnnouncement('Time expired. The answer has been revealed.')
    onAnswer({
      questionId: question.id,
      chosen,
      correct: chosen === question.answer,
      timeMs: session.limitMs,
      timedOut: chosen === null,
    })
  }, [left, answered, onAnswer, question.id, question.answer, session.limitMs])

  const submit = () => {
    if (answered) return
    onAnswer({
      questionId: question.id,
      chosen: selected,
      correct: selected === question.answer,
      timeMs: Math.max(0, session.limitMs - left),
      timedOut: selected === null,
    })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (!answered) {
        const numeric = ['1', '2', '3', '4', '5'].indexOf(event.key)
        if (numeric >= 0 && question.options[numeric]) {
          event.preventDefault()
          setSelected(question.options[numeric].key)
          return
        }
        const letter = event.key.toUpperCase()
        if (question.options.some((option) => option.key === letter)) {
          event.preventDefault()
          setSelected(letter)
          return
        }
        if (event.key === 'Enter' && selected) {
          event.preventDefault()
          submit()
        }
      } else if (event.key === 'Enter') {
        event.preventDefault()
        onNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const handleExit = () => {
    if (window.confirm('Leave this session? Answers in this session will be lost.')) {
      onExit()
    }
  }

  const topic = question.topics[0]
    ? topicName(taxonomy, question.flk, question.subject, question.topics[0])
    : null

  const correctSoFar = session.answers.filter((answer) => answer.correct).length
  const progress = ((session.index + (answered ? 1 : 0)) / session.questions.length) * 100

  return (
    <div className="quiz-page">
      <div className="quiz-top">
        <button className="icon-button" type="button" onClick={handleExit} aria-label="Exit session">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M15 18l-6-6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="quiz-position">
          <div className="quiz-position-text">
            <span>
              Question {session.index + 1} <span className="muted">of {session.questions.length}</span>
            </span>
            <span className="quiz-score">{correctSoFar} correct</span>
          </div>
          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <TimerRing remainingMs={left} totalMs={session.limitMs} />
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="question-card" ref={cardRef}>
        <div className="question-meta">
          <span className={`tag tag-${question.flk.toLowerCase()}`}>{question.flk}</span>
          <span>{subjectName(taxonomy, question.flk, question.subject)}</span>
          {topic ? (
            <>
              <span className="meta-dot" aria-hidden="true">
                ·
              </span>
              <span className="meta-topic">{topic}</span>
            </>
          ) : null}
        </div>

        <p className="stem">{question.stem}</p>

        <div className="options" role="group" aria-label="Answer options">
          {question.options.map((option) => {
            const state = !answered
              ? selected === option.key
                ? 'selected'
                : 'idle'
              : option.key === question.answer
                ? 'correct'
                : option.key === record?.chosen
                  ? 'wrong'
                  : 'dim'
            return (
              <button
                key={option.key}
                type="button"
                className={`option option-${state}`}
                aria-pressed={!answered ? selected === option.key : option.key === record?.chosen}
                disabled={answered}
                onClick={() => setSelected(option.key)}
              >
                <span className="option-key">{option.key}</span>
                <span className="option-text">{option.text}</span>
                {answered && option.key === question.answer ? (
                  <span className="option-icon" aria-label="Correct answer">
                    ✓
                  </span>
                ) : answered && option.key === record?.chosen ? (
                  <span className="option-icon" aria-label="Your answer, incorrect">
                    ✕
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>

        {!answered ? (
          <div className="quiz-actions">
            <span className="hint">Keys 1–{question.options.length} or A–{question.options[question.options.length - 1].key} · Enter to submit</span>
            <button
              className="btn btn-primary"
              type="button"
              disabled={!selected}
              onClick={submit}
            >
              Submit answer
            </button>
          </div>
        ) : (
          <div className={`feedback feedback-${record?.correct ? 'correct' : 'wrong'}`}>
            <div className="feedback-head">
              <span className="verdict-pill">
                {record?.correct ? 'Correct' : record?.timedOut ? 'Time expired' : 'Not quite'}
              </span>
              <span className="feedback-time">
                {record?.timedOut ? 'No answer submitted' : `Answered in ${clock(record?.timeMs ?? 0)}`}
              </span>
            </div>

            <h2 className="feedback-title">
              {record?.correct
                ? 'That is the best answer.'
                : `The best answer is ${question.answer}.`}
            </h2>

            {!record?.correct && record?.chosen ? (
              <p className="feedback-chosen">
                You chose <strong>{record.chosen}</strong>.
              </p>
            ) : null}

            <div className="reasoning">
              <h3>Why {question.answer} is best</h3>
              {question.reasoning.split(/\n{2,}/).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {question.whyWrong && Object.keys(question.whyWrong).length > 0 ? (
              <div className="why-wrong">
                <h3>Why the other options fail</h3>
                <ul>
                  {question.options
                    .filter((option) => option.key !== question.answer && question.whyWrong?.[option.key])
                    .map((option) => (
                      <li key={option.key}>
                        <span className="why-key">{option.key}</span>
                        <span>{question.whyWrong?.[option.key]}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}

            <div className="authorities">
              <h3>Authority</h3>
              <ul>
                {question.authorities.map((authority, index) => (
                  <li key={`${authority.cite}-${index}`}>
                    <span className="authority-type">{authority.type}</span>
                    {authority.url ? (
                      <a href={authority.url} target="_blank" rel="noreferrer">
                        {authority.cite}
                      </a>
                    ) : (
                      <span>{authority.cite}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="feedback-meta">
              <span>Law as at {question.lawAsOf}</span>
              {question.verification ? (
                <span>
                  {question.verification.approvals} independent reviews
                  {question.verification.crossModelApprovals === false
                    ? ' (cross-model check pending)'
                    : ''}
                  {question.verification.lawCheckedAt
                    ? ` · law checked ${question.verification.lawCheckedAt}`
                    : ''}
                </span>
              ) : null}
            </div>

            <p className="feedback-dispute">
              Think this question or its answer is wrong? Open an issue on GitHub and a reviewer
              will look at it:{' '}
              <a href={issueHref(question.id, question.stem)} target="_blank" rel="noreferrer">
                dispute this question
              </a>
              .
            </p>

            <div className="feedback-actions">
              <button className="btn btn-primary btn-large" type="button" onClick={onNext}>
                {isLast ? 'Finish session' : 'Next question'}
              </button>
              {!isLast ? <span className="hint">or press Enter</span> : null}
            </div>

            {!record?.correct ? (
              <div className="feedback-sim">
                {(() => {
                  const sim = simulatorFor(question.id)
                  return sim ? (
                    <a className="btn btn-ghost" href={sim.href}>
                      {sim.label}
                    </a>
                  ) : null
                })()}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

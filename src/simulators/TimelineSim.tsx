import { useMemo, useState } from 'react'
import { simulatorQuestion } from '../lib/simulatorQuestions'
import type { SimulatorQuestion } from '../lib/simulatorQuestions'
import {
  BINDINGS,
  LIBRARIES,
  SUBJECT_LABELS,
  SUBJECT_ORDER,
  normaliseInputs,
} from './timelines/bindings'
import {
  addDays,
  daysBetween,
  daysWord,
  formatDate,
  formatShort,
  instantiate,
  midpointDate,
  workingDaysBetween,
} from './timelines/engine'
import type { ResolvedEvent } from './timelines/engine'
import type {
  Flk,
  QuestionBinding,
  SubjectId,
  TimelineSource,
} from './timelines/types'
import './timeline.css'

/* ------------------------------------------------------------------ */
/* Small presentation helpers.                                        */
/* ------------------------------------------------------------------ */

function statusLabel(event: ResolvedEvent, diff: number): string {
  const abs = Math.abs(diff)
  if (event.kind === 'goal') {
    if (diff === 0) return 'goal · today'
    if (diff > 0) return `goal · in ${diff} ${daysWord(diff)}`
    return `goal · ${abs} ${daysWord(abs)} ago`
  }
  if (event.kind === 'deadline') {
    if (diff === 0) return 'due today'
    if (diff > 0) return `${diff} ${daysWord(diff)} left`
    return `${abs} ${daysWord(abs)} ago`
  }
  if (diff === 0) return 'today'
  if (diff > 0) return `in ${diff} ${daysWord(diff)}`
  return `${abs} ${daysWord(abs)} ago`
}

function positionSentence(events: ResolvedEvent[], today: string): string {
  const onTodayStep = events.find(
    (event) => event.date === today && event.kind !== 'goal',
  )
  const onTodayGoal = events.find(
    (event) => event.date === today && event.kind === 'goal',
  )
  const before = events.filter((event) => daysBetween(today, event.date) < 0)
  const after = events.filter((event) => daysBetween(today, event.date) > 0)
  const previous = before[before.length - 1]
  const next = after[0]

  if (onTodayStep) return `Today is the day for “${onTodayStep.title}”.`
  if (onTodayGoal) return `Today is the goal date: “${onTodayGoal.title}”.`
  if (previous && next) {
    const afterDays = daysBetween(previous.date, today)
    const beforeDays = daysBetween(today, next.date)
    return `Today is ${afterDays} ${daysWord(afterDays)} after “${previous.title}” and ${beforeDays} ${daysWord(beforeDays)} before “${next.title}”.`
  }
  if (next) {
    const beforeDays = daysBetween(today, next.date)
    return `Today is ${beforeDays} ${daysWord(beforeDays)} before “${next.title}”, the first date in this timeline.`
  }
  if (previous) {
    const afterDays = daysBetween(previous.date, today)
    return `Today is ${afterDays} ${daysWord(afterDays)} after “${previous.title}”, the last date in this timeline.`
  }
  return 'Today is outside the dates in this timeline.'
}

function nextStep(
  events: ResolvedEvent[],
  today: string,
): ResolvedEvent | undefined {
  const steps = events.filter((event) => event.kind !== 'goal')
  return (
    steps.find((event) => daysBetween(today, event.date) >= 0) ??
    events.find(
      (event) => event.kind === 'goal' && daysBetween(today, event.date) >= 0,
    ) ??
    events[events.length - 1]
  )
}

function previousEvent(
  events: ResolvedEvent[],
  today: string,
): ResolvedEvent | undefined {
  const before = events.filter((event) => daysBetween(event.date, today) > 0)
  return before[before.length - 1]
}

function goalEvent(events: ResolvedEvent[]): ResolvedEvent | undefined {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    if (events[index].kind === 'goal') return events[index]
  }
  return undefined
}

function uniqueSources(events: ResolvedEvent[]): TimelineSource[] {
  const seen = new Map<string, TimelineSource>()
  for (const event of events) {
    const key = `${event.source.label}|${event.source.url ?? ''}`
    if (!seen.has(key)) seen.set(key, event.source)
  }
  return [...seen.values()]
}

function shortQuestionLabel(
  question: SimulatorQuestion | undefined,
  id: string,
): { title: string; meta: string } {
  if (!question) return { title: 'Question not available', meta: id }
  const clean = question.stem.replace(/\s+/g, ' ').trim()
  // A stem is a scenario, so its opening clause usually names the situation. Cut at a sensible
  // boundary rather than mid-word, and never show a bare id as the title.
  const cut = clean.slice(0, 110)
  const boundary = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('; '))
  const title = boundary > 40 ? cut.slice(0, boundary + 1) : `${cut.trimEnd()}…`
  return {
    title,
    meta: question.verified ? 'Verified' : 'In review',
  }
}

interface SubjectGroup {
  subject: SubjectId
  label: string
  bindings: QuestionBinding[]
}

interface FlkGroup {
  flk: Flk
  subjects: SubjectGroup[]
}

const FLK_GROUPS: FlkGroup[] = (['FLK1', 'FLK2'] as const)
  .map((flk) => ({
    flk,
    subjects: SUBJECT_ORDER.filter(
      (subject) =>
        LIBRARIES[subject].flk === flk &&
        BINDINGS.some((binding) => binding.subject === subject),
    ).map((subject) => ({
      subject,
      label: SUBJECT_LABELS[subject],
      bindings: BINDINGS.filter(
        (binding) => binding.subject === subject,
      ).sort((a, b) => a.questionId.localeCompare(b.questionId)),
    })),
  }))
  .filter((group) => group.subjects.length > 0)

/* ------------------------------------------------------------------ */
/* Component.                                                         */
/* ------------------------------------------------------------------ */

const INITIAL_BINDING = BINDINGS[0]

export function TimelineSim() {
  const [selectedId, setSelectedId] = useState(
    INITIAL_BINDING?.questionId ?? '',
  )
  const [todayOverride, setTodayOverride] = useState<string | null>(null)
  const [questionOverride, setQuestionOverride] = useState<string | null>(null)

  const binding =
    BINDINGS.find((item) => item.questionId === selectedId) ?? INITIAL_BINDING

  const timeline = useMemo(() => {
    if (!binding) return null
    return instantiate(
      binding,
      LIBRARIES[binding.subject],
      normaliseInputs(binding),
    )
  }, [binding])

  const events = timeline?.events ?? []
  const defaultToday =
    events.length > 0
      ? midpointDate(events[0].date, events[events.length - 1].date)
      : ''
  const today =
    todayOverride && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
      ? todayOverride
      : defaultToday

  const jumpOptions = useMemo(() => {
    const seen = new Map<string, ResolvedEvent>()
    for (const event of events) {
      if (!seen.has(event.date)) seen.set(event.date, event)
    }
    return [...seen.values()]
  }, [events])

  if (!binding || !timeline) {
    return (
      <section className="sim-card">
        <h2>Timelines are not available</h2>
        <p className="sim-note">
          No timeline goes with this question yet. Choose another from the list above.
        </p>
      </section>
    )
  }

  const library = timeline.library
  const sources = uniqueSources(events)
  const next = events.length > 0 ? nextStep(events, today) : undefined
  const previous = previousEvent(events, today)
  const goal = goalEvent(events)
  const spanStart = events[0]?.date ?? ''
  const spanEnd = events[events.length - 1]?.date ?? ''
  const timelineOver = spanEnd !== '' && daysBetween(spanEnd, today) > 0
  const daysLeft = next ? daysBetween(today, next.date) : 0
  const nextIndex = next ? events.indexOf(next) : -1
  const following: ResolvedEvent | undefined =
    nextIndex >= 0 ? events[nextIndex + 1] : undefined
  const workingLeft = next?.workingFrom
    ? workingDaysBetween(today, next.date)
    : null
  const nextDeadline = events.find(
    (event) => event.kind === 'deadline' && daysBetween(today, event.date) > 0,
  )

  const thenWhat = !next
    ? 'Nothing further is scheduled in this timeline.'
    : timelineOver
      ? 'Nothing further is scheduled in this timeline.'
      : next.kind === 'goal'
        ? `This is the goal: ${next.title}.`
        : next.then ??
          (following
            ? following.kind === 'goal'
              ? `The goal: ${following.title}.`
              : `${following.title}, on ${formatDate(following.date)}.`
            : 'Nothing further is scheduled in this timeline.')

  const spanDays = spanStart && spanEnd ? daysBetween(spanStart, spanEnd) : 0
  const progress =
    spanDays <= 0
      ? today && spanStart && daysBetween(spanStart, today) >= 0
        ? 100
        : 0
      : Math.round(
          (Math.min(
            spanDays,
            Math.max(0, daysBetween(spanStart, today)),
          ) /
            spanDays) *
            100,
        )
  const outside =
    spanStart && spanEnd
      ? daysBetween(spanStart, today) < 0
        ? 'before'
        : daysBetween(spanEnd, today) > 0
          ? 'after'
          : null
      : null

  const questionId = questionOverride ?? binding.questionId
  const question = simulatorQuestion(questionId)
  const jumpValue = jumpOptions.some((option) => option.date === today)
    ? today
    : ''

  function pickBinding(id: string) {
    setSelectedId(id)
    setTodayOverride(null)
    setQuestionOverride(null)
  }

  function setToday(value: string) {
    setTodayOverride(value || null)
  }

  function stepToday(days: number) {
    if (!today) return
    setTodayOverride(addDays(today, days))
  }

  function jumpToNextDeadline() {
    if (nextDeadline) setTodayOverride(nextDeadline.date)
  }

  return (
    <div className="tl-root">
      <section className="sim-card tl-head">
        <p className="tl-eyebrow">Timeline simulator</p>
        <h2>Where are you, and what happens next?</h2>
        <p className="sim-note">
          Pick a subject and a question. The timeline is built from that
          subject’s full event library; only the events the question’s facts
          reach are shown. Move “today” to see the status, the next step and the
          days left. Every event links to the source it comes from and the date
          that source was checked.
        </p>
      </section>

      <section className="sim-card tl-picker">
        <h2>Choose a question</h2>
        <p className="sim-note">
          Subjects are grouped by FLK. A question contributes only its dates and
          day-counts; the subject library supplies the rest.
        </p>
        <div className="tl-flk-groups">
          {FLK_GROUPS.map((group) => (
            <div key={group.flk} className="tl-flk-group">
              <h3 className="tl-flk-heading">{group.flk}</h3>
              {group.subjects.map((subjectGroup) => {
                const headingId = `tl-subject-${group.flk}-${subjectGroup.subject}`
                return (
                  <section
                    key={subjectGroup.subject}
                    className="tl-subject-group"
                    aria-labelledby={headingId}
                  >
                    <h4 id={headingId} className="tl-subject-heading">
                      {subjectGroup.label}{' '}
                      <span className="tl-subject-count">
                        ({subjectGroup.bindings.length})
                      </span>
                    </h4>
                    <div
                      className="tl-picker-grid"
                      role="group"
                      aria-label={`${subjectGroup.label} questions`}
                    >
                      {subjectGroup.bindings.map((item) => {
                        const entryQuestion = simulatorQuestion(item.questionId)
                        const label = shortQuestionLabel(
                          entryQuestion,
                          item.questionId,
                        )
                        return (
                          <button
                            key={item.questionId}
                            type="button"
                            className={
                              item.questionId === binding.questionId
                                ? 'tl-pick active'
                                : 'tl-pick'
                            }
                            aria-pressed={
                              item.questionId === binding.questionId
                            }
                            onClick={() => pickBinding(item.questionId)}
                          >
                            <strong>{label.title}</strong>
                            <span>{label.meta}</span>
                          </button>
                        )
                      })}
                    </div>
                  </section>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <div className="sim-grid">
        <section className="sim-card">
          <p className="tl-eyebrow">
            {library.flk} · {SUBJECT_LABELS[binding.subject]}
          </p>
          <h2>{library.title}</h2>
          <p className="sim-note tl-library-note">
            Showing {events.length} of {library.events.length} events in the{' '}
            {library.title} library. The events not shown need facts this
            question does not supply, or are optional steps this binding does
            not enable.
          </p>
          <p className="sim-note">
            Linked question: {binding.questionId}.
          </p>
        </section>

        <section className="sim-card">
          <h2>Set today</h2>
          <label className="sim-field" htmlFor="tl-today">
            <span>Today</span>
            <input
              id="tl-today"
              type="date"
              value={today}
              onChange={(event) => setToday(event.target.value)}
            />
          </label>
          <label className="sim-field tl-jump" htmlFor="tl-jump">
            <span>Jump to a date</span>
            <select
              id="tl-jump"
              value={jumpValue}
              onChange={(event) => setToday(event.target.value)}
            >
              <option value="">Choose a date</option>
              {jumpOptions.map((option) => (
                <option key={option.date} value={option.date}>
                  {formatShort(option.date)} — {option.title}
                </option>
              ))}
            </select>
          </label>
          <div className="sim-actions">
            <button
              type="button"
              className="sim-button"
              onClick={() => stepToday(-1)}
              disabled={!today}
            >
              Previous day
            </button>
            <button
              type="button"
              className="sim-button"
              onClick={() => stepToday(1)}
              disabled={!today}
            >
              Next day
            </button>
            <button
              type="button"
              className="sim-button"
              onClick={jumpToNextDeadline}
              disabled={!nextDeadline}
            >
              Next deadline
            </button>
            <button
              type="button"
              className="sim-button"
              onClick={() => setTodayOverride(null)}
              disabled={!todayOverride}
            >
              Reset
            </button>
          </div>
          <p className="sim-note">
            The default sits at the midpoint of this timeline. Move it to watch
            the status chips, the next step and the days-left figure change.
          </p>
        </section>
      </div>

      {timeline.errors.length > 0 && (
        <section className="sim-card tl-error" role="alert">
          <h2>Some dates could not be built</h2>
          <ul>
            {timeline.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </section>
      )}

      {events.length === 0 ? (
        <section className="sim-card">
          <h2>No events apply</h2>
          <p className="sim-note">
            This question does not supply enough dates for the {library.title} timeline. Choose
            another question above.
          </p>
        </section>
      ) : (
        <>
          <section className="sim-card tl-summary" aria-live="polite">
            <h2>Where you are</h2>
            <div className="tl-summary-grid">
              <div className="tl-position">
                <span className="tl-k">Position</span>
                <p>{positionSentence(events, today)}</p>
              </div>
              <div>
                <span className="tl-k">Next step</span>
                <p>
                  <strong>
                    {timelineOver
                      ? 'No further step in this timeline'
                      : next?.title ?? 'No step'}
                  </strong>
                </p>
                <p className="sim-note">
                  {timelineOver
                    ? `The last date was ${formatDate(spanEnd)}.`
                    : next
                      ? formatDate(next.date)
                      : 'No date.'}
                </p>
              </div>
              <div>
                <span className="tl-k">Days left</span>
                {timelineOver || !next ? (
                  <>
                    <p className="tl-big">—</p>
                    <p className="sim-note">The last date has passed.</p>
                  </>
                ) : daysLeft > 0 ? (
                  <>
                    <p className="tl-big sim-figure">{daysLeft}</p>
                    <p className="sim-note">
                      calendar {daysWord(daysLeft)}
                      {workingLeft !== null
                        ? ` · ${workingLeft} working ${daysWord(workingLeft)}`
                        : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="tl-big">Today</p>
                    <p className="sim-note">The next step is due today.</p>
                  </>
                )}
              </div>
              <div>
                <span className="tl-k">What came before</span>
                <p>
                  {previous
                    ? previous.title
                    : 'No earlier date in this timeline.'}
                </p>
                <p className="sim-note">
                  {previous
                    ? formatDate(previous.date)
                    : 'Today is at or before the first event.'}
                </p>
              </div>
              <div className="tl-wide">
                <span className="tl-k">Then what</span>
                <p>{thenWhat}</p>
              </div>
              <div className="tl-goal-cell">
                <span className="tl-k">Goal</span>
                <p>
                  {goal ? goal.title : 'No goal event in this timeline.'}
                </p>
                <p className="sim-note">{goal ? formatDate(goal.date) : ''}</p>
              </div>
            </div>

            <div className="tl-progress">
              <div
                className="tl-progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label={`Timeline progress: ${progress} per cent`}
              >
                <div
                  className="tl-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="tl-progress-labels">
                <span>{formatShort(spanStart)}</span>
                <span>{progress}% of the way through</span>
                <span>{formatShort(spanEnd)}</span>
              </div>
              {outside && (
                <p className="sim-note tl-outside">
                  Today is {outside} the dates in this timeline, so the bar is
                  shown at its nearest end.
                </p>
              )}
            </div>
          </section>

          <section className="sim-card tl-timeline-card">
            <h2>The timeline</h2>
            <div className="tl-rail-scroll">
              <ol className="tl-rail" aria-label="Timeline events">
                {events.map((event) => {
                  const diff = daysBetween(today, event.date)
                  const isPast = diff < 0
                  const isToday = diff === 0
                  const isNext = next === event
                  const isGoal = event.kind === 'goal'
                  const badgeTone = isGoal
                    ? 'good'
                    : isToday
                      ? 'warn'
                      : event.kind === 'deadline' && diff >= 0 && diff <= 14
                        ? 'warn'
                        : event.kind === 'deadline' && diff < 0
                          ? 'bad'
                          : ''
                  const badgeClass = ['sim-badge', badgeTone]
                    .filter(Boolean)
                    .join(' ')
                  const nodeClass = [
                    'tl-node',
                    isPast ? 'is-past' : '',
                    isToday ? 'is-today' : '',
                    isNext ? 'is-next' : '',
                    isGoal ? 'is-goal' : '',
                    `is-${event.kind}`,
                  ]
                    .filter(Boolean)
                    .join(' ')

                  return (
                    <li
                      key={event.id}
                      className={nodeClass}
                      aria-current={isToday ? 'date' : undefined}
                    >
                      <span className="tl-dot" aria-hidden="true" />
                      <div className="tl-node-body">
                        <div className="tl-node-top">
                          <time className="tl-date" dateTime={event.date}>
                            {formatShort(event.date)}
                          </time>
                          <span className={badgeClass}>
                            {statusLabel(event, diff)}
                          </span>
                        </div>
                        <h3 className="tl-node-title">{event.title}</h3>
                        <p className="tl-detail">{event.detail}</p>
                        <p className="tl-rule">{event.rule}</p>
                        <p className="tl-calc sim-figure">{event.calc}</p>
                        <p className="sim-cite">
                          Source:{' '}
                          {event.source.url ? (
                            <a
                              href={event.source.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {event.source.short}
                            </a>
                          ) : (
                            event.source.short
                          )}{' '}
                          · checked {formatDate(event.source.checkedOn)}
                        </p>
                        {event.questionId &&
                          event.questionId !== questionId && (
                            <button
                              type="button"
                              className="sim-button tl-event-question"
                              onClick={() =>
                                setQuestionOverride(event.questionId ?? null)
                              }
                            >
                              Practise this point
                            </button>
                          )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </section>
        </>
      )}

      <section className="sim-card tl-question">
        <h2>Practise the linked question</h2>
        {questionOverride && questionOverride !== binding.questionId && (
          <div className="sim-actions">
            <button
              type="button"
              className="sim-button"
              onClick={() => setQuestionOverride(null)}
            >
              Back to the selected question
            </button>
          </div>
        )}
        {question ? (
          <>
            <p className="sim-note">
              {question.id} ·{' '}
              {question.verified ? 'verified bank question' : 'in review'} · law
              as at {question.lawAsOf}
            </p>
            {questionId === binding.questionId && binding.note && (
              <p className="sim-note tl-question-note">{binding.note}</p>
            )}
            <p className="tl-stem">{question.stem}</p>
            <ol className="tl-options">
              {question.options.map((option) => (
                <li key={option.key}>
                  <strong>{option.key}</strong> {option.text}
                </li>
              ))}
            </ol>
            <details>
              <summary>Show the answer and reasoning</summary>
              <p>
                <strong>Answer {question.answer}.</strong> {question.reasoning}
              </p>
              <ul className="tl-why">
                {Object.entries(question.whyWrong).map(([key, text]) => (
                  <li key={key}>
                    <strong>{key}:</strong> {text}
                  </li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <p className="sim-note">
            The linked question is not available in this version of the app.
          </p>
        )}
      </section>

      {sources.length > 0 && (
        <section className="sim-card tl-sources">
          <h2>Sources and dates</h2>
          <p className="sim-note">
            Every date above is linked to the source it comes from. Each source
            shows the date it was checked.
          </p>
          <ul>
            {sources.map((source) => (
              <li key={`${source.label}|${source.url ?? ''}`}>
                {source.url ? (
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.label}
                  </a>
                ) : (
                  <span>{source.label}</span>
                )}
                <span className="sim-cite">
                  Checked {formatDate(source.checkedOn)}. {source.note}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

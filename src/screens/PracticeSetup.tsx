import { useState } from 'react'
import type { FlkId, Question, Settings, Scope, Taxonomy } from '../lib/types'
import { filterQuestions, scopeLabel } from '../lib/bank'
import { navigate } from '../lib/router'

const TIMER_CHOICES = [
  { seconds: 84, label: '84s · 1.4 min', note: 'default' },
  { seconds: 102, label: '102s · 1.7 min', note: 'SRA pace' },
  { seconds: 108, label: '108s · 1.8 min', note: 'SRA average' },
  { seconds: 120, label: '120s · 2.0 min', note: 'relaxed' },
]

export function PracticeSetup({
  taxonomy,
  questions,
  settings,
  onSettingsChange,
  initialFlk,
  initialSubject,
  initialTopic,
  onStart,
}: {
  taxonomy: Taxonomy
  questions: Question[]
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  initialFlk?: string
  initialSubject?: string
  initialTopic?: string
  onStart: (scope: Scope, count: number) => void
}) {
  const startFlk = taxonomy.flks.find((f) => f.id === initialFlk)?.id ?? null
  const startSubject =
    startFlk && initialSubject
      ? taxonomy.flks.find((f) => f.id === startFlk)?.subjects.find((s) => s.id === initialSubject)
      : undefined
  const startTopic =
    startSubject && initialTopic
      ? startSubject.topics.find((t) => t.id === initialTopic)?.id
      : undefined

  const flkId: FlkId | null = startFlk ?? null
  const subjectId = startSubject?.id ?? null
  const topicId = startTopic ?? null

  const flk = flkId ? taxonomy.flks.find((f) => f.id === flkId) : undefined
  const subject = subjectId ? flk?.subjects.find((s) => s.id === subjectId) : undefined

  const scope: Scope =
    topicId && flkId && subjectId
      ? { kind: 'topic', flk: flkId, subject: subjectId, topic: topicId }
      : subjectId && flkId
        ? { kind: 'subject', flk: flkId, subject: subjectId }
        : flkId
          ? { kind: 'flk', flk: flkId }
          : { kind: 'all' }

  const available = filterQuestions(questions, scope)
  const [countChoice, setCountChoice] = useState<number | 'all'>(20)

  const chosenCount =
    available.length === 0
      ? 0
      : countChoice === 'all'
        ? available.length
        : Math.min(countChoice, available.length)

  const chooseScope = (
    nextFlk: FlkId | null,
    nextSubject: string | null = null,
    nextTopic: string | null = null,
  ) => {
    const path = nextSubject
      ? `practice/${nextFlk}/${nextSubject}${nextTopic ? `/${nextTopic}` : ''}`
      : nextFlk
        ? `practice/${nextFlk}`
        : 'practice'
    navigate(path)
  }

  const countChoices = [10, 20, 40].filter((n) => n < available.length)

  return (
    <div className="stack page-narrow">
      <div className="page-head">
        <div>
          <p className="eyebrow">New session</p>
          <h1>Set up your practice</h1>
          <p className="lede">
            {settings.secondsPerQuestion} seconds per question · answers and reasoning revealed after
            you submit.
          </p>
        </div>
        <button className="btn btn-ghost" type="button" onClick={() => navigate('home')}>
          Cancel
        </button>
      </div>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">1</span>
          <div>
            <h2>Scope</h2>
            <p>Choose how wide the session should range.</p>
          </div>
        </header>

        <div className="segmented" role="group" aria-label="FLK scope">
          {[{ value: null as FlkId | null, label: 'All FLKs' }, ...taxonomy.flks.map((f) => ({ value: f.id as FlkId, label: f.name }))].map(
            (option) => (
              <button
                key={option.label}
                type="button"
                className={flkId === option.value ? 'segment active' : 'segment'}
                aria-pressed={flkId === option.value}
                onClick={() => chooseScope(option.value)}
              >
                {option.label}
              </button>
            ),
          )}
        </div>

        <div className="subject-groups">
          {(flk ? [flk] : taxonomy.flks).map((group) => (
            <div key={group.id} className="subject-group">
              <div className="subject-group-head">
                <span className="group-label">{group.name}</span>
                <span className="group-meta">
                  {questions.filter((q) => q.flk === group.id).length} verified
                </span>
              </div>
              <div className="chip-grid">
                {group.subjects.map((s) => {
                  const countForSubject = questions.filter(
                    (q) => q.flk === group.id && q.subject === s.id,
                  ).length
                  const active = flkId === group.id && subjectId === s.id
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={active ? 'subject-chip active' : 'subject-chip'}
                      aria-pressed={active}
                      onClick={() => (active ? chooseScope(group.id) : chooseScope(group.id, s.id))}
                    >
                      <span>{s.name}</span>
                      <span className={countForSubject > 0 ? 'chip-count' : 'chip-count empty'}>
                        {countForSubject > 0 ? countForSubject : '—'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {subject ? (
          <label className="field">
            <span>Topic</span>
            <select
              value={topicId ?? ''}
              onChange={(event) => chooseScope(flkId, subject.id, event.target.value || null)}
            >
              <option value="">All {subject.name} topics</option>
              {subject.topics.map((t) => {
                const topicCount = questions.filter(
                  (q) => q.flk === flkId && q.subject === subject.id && q.topics.includes(t.id),
                ).length
                return (
                  <option key={t.id} value={t.id}>
                    {t.name} ({topicCount})
                  </option>
                )
              })}
            </select>
          </label>
        ) : null}
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">2</span>
          <div>
            <h2>Session</h2>
            <p>Length and timing. The clock freezes the moment you submit.</p>
          </div>
        </header>

        <div className="settings-grid">
          <div className="field">
            <span>Questions</span>
            <div className="count-chips" role="group" aria-label="Number of questions">
              {countChoices.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={chosenCount === n ? 'count-chip active' : 'count-chip'}
                  aria-pressed={chosenCount === n}
                  onClick={() => setCountChoice(n)}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                className={chosenCount === available.length && available.length > 0 ? 'count-chip active' : 'count-chip'}
                aria-pressed={chosenCount === available.length && available.length > 0}
                onClick={() => setCountChoice('all')}
              >
                All {available.length}
              </button>
            </div>
            <span className="field-note">
              {available.length} verified question{available.length === 1 ? '' : 's'} in this scope.
            </span>
          </div>

          <label className="field">
            <span>Seconds per question</span>
            <select
              value={settings.secondsPerQuestion}
              onChange={(event) =>
                onSettingsChange({ ...settings, secondsPerQuestion: Number(event.target.value) })
              }
            >
              {TIMER_CHOICES.map((choice) => (
                <option key={choice.seconds} value={choice.seconds}>
                  {choice.label} — {choice.note}
                </option>
              ))}
            </select>
            <span className="field-note">
              SQE1 allows about 1.8 minutes per question across 170 questions.
            </span>
          </label>
        </div>

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.smartMix}
            onChange={(event) => onSettingsChange({ ...settings, smartMix: event.target.checked })}
          />
          <span>
            <strong>Smart mix</strong>
            <span>Prioritise questions you have not seen, then ones you got wrong.</span>
          </span>
        </label>
      </section>

      {available.length === 0 ? (
        <div className="callout callout-warning">
          <strong>No verified questions in this scope yet.</strong>
          <p>
            The bank grows subject by subject. <a href="#/practice">Try all subjects</a> or read how
            questions are added in <a href="#/about">About</a>.
          </p>
        </div>
      ) : null}

      <div className="start-bar">
        <div className="start-summary">
          <span className="start-scope">{scopeLabel(taxonomy, scope)}</span>
          <span className="start-meta">
            {available.length === 0
              ? 'Nothing to practise yet'
              : `${chosenCount} question${chosenCount === 1 ? '' : 's'} · about ${Math.ceil(
                  (chosenCount * settings.secondsPerQuestion) / 60,
                )} min`}
          </span>
        </div>
        <button
          className="btn btn-primary btn-large"
          type="button"
          disabled={available.length === 0}
          onClick={() => onStart(scope, chosenCount)}
        >
          Begin session
        </button>
      </div>
    </div>
  )
}

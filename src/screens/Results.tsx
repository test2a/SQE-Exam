import type { Attempt, Question, Taxonomy } from '../lib/types'
import { subjectName } from '../lib/bank'
import { formatDateTime, formatDuration } from '../lib/storage'
import { navigate } from '../lib/router'
import { Bar, ScoreRing } from '../components/Rings'

export function Results({
  attempt,
  taxonomy,
  questions,
  onRetryMissed,
}: {
  attempt: Attempt | undefined
  taxonomy: Taxonomy
  questions: Question[]
  onRetryMissed: (attempt: Attempt) => void
}) {
  if (!attempt) {
    return (
      <div className="stack page-narrow">
        <div className="empty-state">
          <p className="eyebrow">Results</p>
          <h1>Session not found</h1>
          <p>This attempt is no longer stored in your browser.</p>
          <button className="btn btn-primary" type="button" onClick={() => navigate('practice')}>
            Start a session
          </button>
        </div>
      </div>
    )
  }

  const byId = new Map(questions.map((q) => [q.id, q]))
  const pct = attempt.total > 0 ? attempt.correct / attempt.total : 0
  const answered = attempt.answers.length
  const avgTime = answered > 0 ? attempt.answers.reduce((sum, a) => sum + a.timeMs, 0) / answered : 0
  const missed = attempt.answers.filter((a) => !a.correct)

  const groups = new Map<string, { label: string; correct: number; total: number }>()
  for (const answer of attempt.answers) {
    const question = byId.get(answer.questionId)
    if (!question) continue
    const key = `${question.flk}/${question.subject}`
    const group = groups.get(key) ?? {
      label: `${question.flk} · ${subjectName(taxonomy, question.flk, question.subject)}`,
      correct: 0,
      total: 0,
    }
    group.total += 1
    if (answer.correct) group.correct += 1
    groups.set(key, group)
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">Session complete</p>
          <h1>Your result</h1>
          <p className="lede">
            {attempt.scopeLabel} · {formatDateTime(attempt.finishedAt)}
          </p>
        </div>
        <button className="btn btn-ghost" type="button" onClick={() => navigate('home')}>
          Home
        </button>
      </div>

      <section className="result-summary">
        <div className="result-score">
          <ScoreRing
            value={pct}
            label={`${Math.round(pct * 100)}%`}
            caption={`${attempt.correct} of ${attempt.total}`}
          />
        </div>
        <dl className="result-stats">
          <div>
            <dt>Correct</dt>
            <dd>
              {attempt.correct}
              <span className="stat-denom">/{attempt.total}</span>
            </dd>
          </div>
          <div>
            <dt>Time on task</dt>
            <dd>{formatDuration(attempt.durationMs)}</dd>
          </div>
          <div>
            <dt>Average per answer</dt>
            <dd>{formatDuration(avgTime)}</dd>
          </div>
          <div>
            <dt>Timer</dt>
            <dd>{Math.round(attempt.limitMs / 1000)}s</dd>
          </div>
        </dl>
      </section>

      {groups.size > 0 ? (
        <section className="panel">
          <header className="panel-head">
            <span className="panel-number">§</span>
            <div>
              <h2>By subject</h2>
              <p>Where this session was strong, and where it was not.</p>
            </div>
          </header>
          <ul className="breakdown-list">
            {[...groups.values()]
              .sort((a, b) => b.total - a.total)
              .map((group) => {
                const groupPct = group.total > 0 ? group.correct / group.total : 0
                return (
                  <li key={group.label}>
                    <div className="breakdown-head">
                      <span>{group.label}</span>
                      <span className="breakdown-score">
                        {group.correct}/{group.total} · {Math.round(groupPct * 100)}%
                      </span>
                    </div>
                    <Bar value={groupPct} tone={groupPct >= 0.6 ? 'good' : 'low'} />
                  </li>
                )
              })}
          </ul>
          <p className="panel-note">
            Raw practice percentage. The real SQE1 is scaled, so treat this as a study signal, not a
            predicted pass mark.
          </p>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Review</p>
            <h2>Every question, with the reasoning</h2>
          </div>
          <span className="section-note">
            {missed.length === 0 ? 'Clean sweep.' : `${missed.length} to revisit`}
          </span>
        </div>

        <ol className="review-list">
          {attempt.answers.map((answer, index) => {
            const question = byId.get(answer.questionId)
            if (!question) {
              return (
                <li className="review-item" key={answer.questionId}>
                  <div className="review-summary static">
                    <span className="review-number">{index + 1}</span>
                    <span className="review-stem">This question is no longer in the bank.</span>
                    <span className={answer.correct ? 'review-badge good' : 'review-badge low'}>
                      {answer.correct ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                </li>
              )
            }
            return (
              <li key={`${answer.questionId}-${index}`}>
                <details className="review-item">
                  <summary className="review-summary">
                    <span className="review-number">{index + 1}</span>
                    <span className="review-stem">{question.stem}</span>
                    <span className={answer.correct ? 'review-badge good' : 'review-badge low'}>
                      {answer.correct ? 'Correct' : answer.timedOut ? 'Timed out' : 'Incorrect'}
                    </span>
                    <span className="review-time">{formatDuration(answer.timeMs)}</span>
                  </summary>
                  <div className="review-body">
                    <p className="review-answer-line">
                      Your answer: <strong>{answer.chosen ?? '—'}</strong> · Best answer:{' '}
                      <strong>{question.answer}</strong>
                    </p>
                    <div className="reasoning">
                      <h3>Reasoning</h3>
                      {question.reasoning.split(/\n{2,}/).map((paragraph, i) => (
                        <p key={i}>{paragraph}</p>
                      ))}
                    </div>
                    {question.whyWrong ? (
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
                        {question.authorities.map((authority, i) => (
                          <li key={`${authority.cite}-${i}`}>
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
                  </div>
                </details>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="result-actions">
        {missed.length > 0 ? (
          <button className="btn btn-primary" type="button" onClick={() => onRetryMissed(attempt)}>
            Practise the {missed.length} you missed
          </button>
        ) : null}
        <button className="btn btn-ghost" type="button" onClick={() => navigate('practice')}>
          New session
        </button>
        <button className="btn btn-ghost" type="button" onClick={() => navigate('history')}>
          History
        </button>
      </div>
    </div>
  )
}

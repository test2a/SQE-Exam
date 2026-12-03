import type { Attempt } from '../lib/types'
import { formatDateTime, formatDuration } from '../lib/storage'
import { navigate } from '../lib/router'
import { Bar } from '../components/Rings'

export function History({ attempts, onClear }: { attempts: Attempt[]; onClear: () => void }) {
  const totalQuestions = attempts.reduce((sum, a) => sum + a.answers.length, 0)
  const totalCorrect = attempts.reduce((sum, a) => sum + a.correct, 0)
  const accuracy = totalQuestions > 0 ? totalCorrect / totalQuestions : null

  const clear = () => {
    if (window.confirm('Delete every saved attempt and reset question statistics? This cannot be undone.')) {
      onClear()
    }
  }

  return (
    <div className="stack page-narrow">
      <div className="page-head">
        <div>
          <p className="eyebrow">Your work</p>
          <h1>History</h1>
          <p className="lede">Stored only in this browser. Nothing leaves your device.</p>
        </div>
        {attempts.length > 0 ? (
          <button className="btn btn-ghost" type="button" onClick={clear}>
            Clear history
          </button>
        ) : null}
      </div>

      {attempts.length === 0 ? (
        <div className="empty-state">
          <h2>No sessions yet</h2>
          <p>Finish a practice session and it will appear here.</p>
          <button className="btn btn-primary" type="button" onClick={() => navigate('practice')}>
            Start practising
          </button>
        </div>
      ) : (
        <>
          <section className="panel">
            <div className="history-stats">
              <div>
                <span className="stat-label">Sessions</span>
                <strong>{attempts.length}</strong>
              </div>
              <div>
                <span className="stat-label">Questions answered</span>
                <strong>{totalQuestions}</strong>
              </div>
              <div>
                <span className="stat-label">Accuracy</span>
                <strong>{accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`}</strong>
              </div>
            </div>
          </section>

          <ol className="attempt-list">
            {attempts.map((attempt) => {
              const pct = attempt.total > 0 ? attempt.correct / attempt.total : 0
              return (
                <li key={attempt.id}>
                  <a className="attempt-card" href={`#/results/${attempt.id}`}>
                    <div className="attempt-card-main">
                      <span className="attempt-when">{formatDateTime(attempt.finishedAt)}</span>
                      <span className="attempt-scope">{attempt.scopeLabel}</span>
                      <span className="attempt-duration">{formatDuration(attempt.durationMs)}</span>
                    </div>
                    <div className="attempt-card-score">
                      <span className="attempt-fraction">
                        {attempt.correct}/{attempt.total}
                      </span>
                      <span className={pct >= 0.6 ? 'attempt-pct good' : 'attempt-pct low'}>
                        {Math.round(pct * 100)}%
                      </span>
                    </div>
                    <Bar value={pct} tone={pct >= 0.6 ? 'good' : 'low'} />
                  </a>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </div>
  )
}

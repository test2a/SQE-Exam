import type { Attempt, QuestionBank, Taxonomy } from '../lib/types'
import { allSubjects, countsBySubject } from '../lib/bank'
import { formatDate } from '../lib/storage'
import { navigate } from '../lib/router'
import type { LibraryStats } from '../lib/storage'

export function Home({
  taxonomy,
  bank,
  attempts,
  library,
}: {
  taxonomy: Taxonomy
  bank: QuestionBank
  attempts: Attempt[]
  library: LibraryStats
}) {
  const counts = countsBySubject(bank.questions)
  const subjects = allSubjects(taxonomy)
  const covered = subjects.filter(({ flk, subject }) => (counts[`${flk.id}/${subject.id}`] ?? 0) > 0)
  const answerAccuracy = library.answered > 0 ? library.correct / library.answered : null
  const lastAttempt = attempts[0]

  return (
    <div className="stack">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">SQE1 · Functioning Legal Knowledge</p>
          <h1>
            Practise the exam,
            <br />
            <em>one reasoned answer</em> at a time.
          </h1>
          <p className="lede">
            Timed single-best-answer questions across FLK1 and FLK2. Every question is
            independently reviewed and carries its reasoning, so a wrong answer teaches you
            something.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-large" type="button" onClick={() => navigate('practice')}>
              Start practising
            </button>
            <button className="btn btn-ghost btn-large" type="button" onClick={() => navigate('study')}>
              Study tools
            </button>
            <button className="btn btn-ghost btn-large" type="button" onClick={() => navigate('about')}>
              How verification works
            </button>
          </div>
        </div>

        <dl className="hero-stats">
          <div>
            <dt>Verified</dt>
            <dd>{bank.questions.length}</dd>
            <span className="stat-note">questions in the bank</span>
          </div>
          <div>
            <dt>Coverage</dt>
            <dd>
              {covered.length}
              <span className="stat-denom">/{subjects.length}</span>
            </dd>
            <span className="stat-note">subjects with questions</span>
          </div>
          <div>
            <dt>Your accuracy</dt>
            <dd>{answerAccuracy === null ? '—' : `${Math.round(answerAccuracy * 100)}%`}</dd>
            <span className="stat-note">
              {library.answered === 0 ? 'no questions answered yet' : `${library.answered} answers`}
            </span>
          </div>
          <div>
            <dt>Streak</dt>
            <dd>{library.streakDays}</dd>
            <span className="stat-note">day{library.streakDays === 1 ? '' : 's'} in a row</span>
          </div>
        </dl>
      </section>

      {bank.questions.length === 0 ? (
        <div className="callout callout-warning">
          <strong>The verified bank is empty right now.</strong>
          <p>
            The app is working, but no question has passed the review gate yet. See{' '}
            <a href="#/about">About</a> for how questions are added and verified.
          </p>
        </div>
      ) : null}

      {lastAttempt ? (
        <section className="resume-strip">
          <div>
            <p className="eyebrow">Last session</p>
            <p className="resume-title">
              {lastAttempt.correct} of {lastAttempt.total} correct · {lastAttempt.scopeLabel}
            </p>
          </div>
          <div className="resume-actions">
            <button className="btn btn-small btn-ghost" type="button" onClick={() => navigate(`results/${lastAttempt.id}`)}>
              Review answers
            </button>
            <button className="btn btn-small btn-primary" type="button" onClick={() => navigate('practice')}>
              Practise again
            </button>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">The syllabus</p>
            <h2>Choose a subject</h2>
          </div>
          <p className="section-note">
            {bank.questions.length > 0
              ? `Bank built ${bank.lastVerifiedAt ? formatDate(new Date(bank.lastVerifiedAt).getTime()) : 'recently'} · ${covered.length} of ${subjects.length} subjects covered`
              : 'Questions are added subject by subject'}
          </p>
        </div>

        <div className="flk-grid">
          {taxonomy.flks.map((flk) => {
            const flkQuestions = bank.questions.filter((q) => q.flk === flk.id).length
            const flkCovered = flk.subjects.filter((s) => (counts[`${flk.id}/${s.id}`] ?? 0) > 0).length
            return (
              <article className="flk-card" key={flk.id}>
                <header className="flk-head">
                  <div>
                    <h3>{flk.name}</h3>
                    <p>{flk.blurb}</p>
                  </div>
                  <div className="flk-count">
                    <strong>{flkQuestions}</strong>
                    <span>questions</span>
                  </div>
                </header>

                <div className="subject-progress">
                  <span>{flkCovered} of {flk.subjects.length} subjects covered</span>
                  <span className="hairline" />
                </div>

                <ul className="subject-list">
                  {flk.subjects.map((subject) => {
                    const count = counts[`${flk.id}/${subject.id}`] ?? 0
                    return (
                      <li key={subject.id}>
                        <button
                          type="button"
                          className="subject-row"
                          onClick={() => navigate(`practice/${flk.id}/${subject.id}`)}
                        >
                          <span className="subject-name">{subject.name}</span>
                          <span className={count > 0 ? 'count-badge' : 'count-badge empty'}>
                            {count > 0 ? count : 'Soon'}
                          </span>
                          <svg viewBox="0 0 24 24" aria-hidden="true" width="14" height="14">
                            <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </article>
            )
          })}
        </div>
      </section>

      {attempts.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Recent work</p>
              <h2>Pick up where you left off</h2>
            </div>
            <a className="text-link" href="#/history">
              All history
            </a>
          </div>
          <ol className="attempt-list compact">
            {attempts.slice(0, 3).map((attempt) => {
              const pct = attempt.total > 0 ? Math.round((attempt.correct / attempt.total) * 100) : 0
              return (
                <li key={attempt.id}>
                  <a className="attempt-row" href={`#/results/${attempt.id}`}>
                    <span className="attempt-when">{formatDate(attempt.finishedAt)}</span>
                    <span className="attempt-scope">{attempt.scopeLabel}</span>
                    <span className="attempt-score">
                      {attempt.correct}/{attempt.total}
                    </span>
                    <span className={`attempt-pct ${pct >= 60 ? 'good' : 'low'}`}>{pct}%</span>
                  </a>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Method</p>
            <h2>Built for the way the exam is marked</h2>
          </div>
        </div>
        <div className="step-grid">
          <article className="step-card">
            <span className="step-number">01</span>
            <h3>Pick your scope</h3>
            <p>All subjects, one FLK, one subject or a single topic. Smart mix surfaces what you have not seen and what you got wrong.</p>
          </article>
          <article className="step-card">
            <span className="step-number">02</span>
            <h3>84 seconds a question</h3>
            <p>The timer starts when the question appears, stops the moment you answer, and restarts only when the next question is shown.</p>
          </article>
          <article className="step-card">
            <span className="step-number">03</span>
            <h3>Read the reasoning</h3>
            <p>Each answer explains why the best option wins, why the others fail, and the statute or case it rests on — with its law-as-at date.</p>
          </article>
        </div>
      </section>

      <section className="bank-strip">
        <div>
          <p className="eyebrow">Question gate</p>
          <h2>Nothing ships on one model's say-so.</h2>
          <p>
            A question enters the app only after two independent reviews (correctness, distractors,
            reasoning, scope and law currency) and resolution of any dispute. The reviewed JSON is
            the only source the app builds from.
          </p>
        </div>
        <div className="bank-strip-actions">
          <button className="btn btn-ghost" type="button" onClick={() => navigate('about')}>
            Read the protocol
          </button>
          <span className="bank-version">Taxonomy {taxonomy.version}</span>
        </div>
      </section>
    </div>
  )
}

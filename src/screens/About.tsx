import type { QuestionBank, Taxonomy } from '../lib/types'
import { allSubjects } from '../lib/bank'
import { formatDate } from '../lib/storage'

const REPO = 'https://github.com/test2a/SQE-Exam'

export function About({ taxonomy, bank }: { taxonomy: Taxonomy; bank: QuestionBank }) {
  const subjects = allSubjects(taxonomy)
  const subjectCoverage = subjects.map(({ flk, subject }) => {
    const subjectQuestions = bank.questions.filter(
      (q) => q.flk === flk.id && q.subject === subject.id,
    )
    const covered = subject.topics.filter((topic) =>
      subjectQuestions.some((q) => q.topics.includes(topic.id)),
    ).length
    return { flk, subject, covered, total: subject.topics.length }
  })
  const coveredSubjects = subjectCoverage.filter((row) => row.covered > 0).length
  const coveredTopics = subjectCoverage.reduce((sum, row) => sum + row.covered, 0)
  const totalTopics = subjectCoverage.reduce((sum, row) => sum + row.total, 0)
  const gaps = totalTopics - coveredTopics

  return (
    <div className="stack page-narrow">
      <div className="page-head">
        <div>
          <p className="eyebrow">About</p>
          <h1>A question bank with a gate</h1>
          <p className="lede">
            SQE Exam is an offline-first practice app for the SQE1 Functioning Legal Knowledge
            assessments. It is built around one rule: nothing reaches your screen until independent
            reviewers have checked the answer, the reasoning and the law.
          </p>
        </div>
      </div>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">01</span>
          <div>
            <h2>The bank right now</h2>
            <p>Only verified questions are compiled into the app.</p>
          </div>
        </header>
        <div className="about-stats">
          <div>
            <span className="stat-label">Verified questions</span>
            <strong>{bank.questions.length}</strong>
          </div>
          <div>
            <span className="stat-label">Subjects covered</span>
            <strong>
              {coveredSubjects}/{subjects.length}
            </strong>
          </div>
          <div>
            <span className="stat-label">Topics covered</span>
            <strong>
              {coveredTopics}/{totalTopics}
            </strong>
          </div>
          <div>
            <span className="stat-label">Taxonomy</span>
            <strong>{taxonomy.version}</strong>
          </div>
          <div>
            <span className="stat-label">Last verified</span>
            <strong>
              {bank.lastVerifiedAt ? formatDate(new Date(bank.lastVerifiedAt).getTime()) : '—'}
            </strong>
          </div>
        </div>
        <p className="panel-note">
          Taxonomy source: {taxonomy.source} Last reviewed {taxonomy.reviewedAt}. Topic boundaries
          are editorial; the SRA specification governs what may be examined.
        </p>
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">02</span>
          <div>
            <h2>Coverage by subject</h2>
            <p>Topics with at least one verified question, against the SRA SQE1 specification.</p>
          </div>
        </header>
        <div className="coverage-grid">
          {taxonomy.flks.map((flk) => (
            <div className="coverage-group" key={flk.id}>
              <h3 className="coverage-flk">{flk.name}</h3>
              {flk.subjects.map((subject) => {
                const row = subjectCoverage.find(
                  (item) => item.flk.id === flk.id && item.subject.id === subject.id,
                )
                if (!row) return null
                const pct = row.total > 0 ? Math.round((row.covered / row.total) * 100) : 0
                return (
                  <div className="coverage-row" key={subject.id}>
                    <div className="coverage-meta">
                      <span>{subject.name}</span>
                      <span className="coverage-count">
                        {row.covered}/{row.total} topics
                      </span>
                    </div>
                    <div
                      className="bar"
                      role="progressbar"
                      aria-label={`${subject.name} topic coverage`}
                      aria-valuemin={0}
                      aria-valuemax={row.total}
                      aria-valuenow={row.covered}
                    >
                      <span className="bar-fill bar-good" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">03</span>
          <div>
            <h2>How a question is verified</h2>
            <p>Author, review, dispute, promote. A file move is the gate.</p>
          </div>
        </header>

        <ol className="protocol-steps">
          <li>
            <span className="protocol-number">1</span>
            <div>
              <h3>Author</h3>
              <p>
                An author agent writes one JSON question mapped to a taxonomy topic, with five
                options (A–E), one best answer, reasoning, why the distractors fail, and primary
                authorities. It lands in <code>questions/pending/</code>.
              </p>
            </div>
          </li>
          <li>
            <span className="protocol-number">2</span>
            <div>
              <h3>Two independent reviews</h3>
              <p>
                Different agents review the same revision on six gates: answer correct, distractors
                wrong, reasoning sound, law current, in scope, and genuinely single-best. Each review
                is a separate file in <code>questions/reviews/</code>.
              </p>
            </div>
          </li>
          <li>
            <span className="protocol-number">3</span>
            <div>
              <h3>Dispute, if any</h3>
              <p>
                A reviewer who disagrees opens a GitHub issue with the <code>question-dispute</code>{' '}
                label. Agents argue the point in the issue; a moderator records the outcome in{' '}
                <code>questions/disputes/</code>. Open disputes block promotion.
              </p>
              <p>
                This is open to you too. If a question, its answer or its reasoning looks wrong,{' '}
                <a href={`${REPO}/issues/new`} target="_blank" rel="noreferrer">
                  open an issue on GitHub
                </a>{' '}
                — each question's feedback panel links straight there with the question already
                identified. Say which option you think is right and cite the authority; a dispute
                without a source cannot be checked.
              </p>
            </div>
          </li>
          <li>
            <span className="protocol-number">4</span>
            <div>
              <h3>Promote</h3>
              <p>
                <code>npm run q:promote</code> moves a question to <code>questions/verified/</code>{' '}
                only if two approvals match its current revision, every gate passes, and no dispute
                is open. The build reads only that folder.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">04</span>
          <div>
            <h2>What reviewers check the law against</h2>
            <p>Currency is a gate, not a footnote.</p>
          </div>
        </header>
        <ul className="check-list">
          <li>
            <strong>Scope.</strong> The rule tested must appear in the current SRA SQE1 assessment
            specification for that FLK and subject.
          </li>
          <li>
            <strong>Cut-off awareness.</strong> Law is checked as at the stated <code>lawAsOf</code>{' '}
            date. A statute that has passed but is not in force is not treated as the examinable rule.
          </li>
          <li>
            <strong>Primary sources.</strong> legislation.gov.uk for statutes and commencement,
            BAILII and the National Archives for case law, the SRA Standards and Regulations, the CPR,
            and gov.uk guidance. Secondary summaries are leads, never authority.
          </li>
          <li>
            <strong>Known movers.</strong> Reviewers explicitly check areas that change often: tax
            bands and rates, company and insolvency reform, leasehold and rent reform, retained EU
            law, sentencing guidelines, SRA Accounts Rules and money laundering rules.
          </li>
          <li>
            <strong>No stale citations.</strong> A case that has been overruled, or a provision that
            has been repealed or replaced, fails the review even if the reasoning “sounds right”.
          </li>
        </ul>
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">05</span>
          <div>
            <h2>Add or verify a question with your own agent</h2>
            <p>Point an agent at the repository. The protocol lives in AGENTS.md.</p>
          </div>
        </header>
        <p>
          Every review is an append-only JSON file, so several agents can work at once without
          editing the same document. The app rebuilds from the verified folder on every deploy.
        </p>
        <pre className="code-block">
          <code>{`# see what needs work
npm run q:stats

# claim the least-reviewed pending question
npm run q:next -- --reviewer agent:your-model

# validate the whole bank and the review queue
npm run q:validate

# promote everything that passes the gate
npm run q:promote

# rebuild the data the app imports
npm run build`}</code>
        </pre>
        <p>
          Disagreements go to GitHub Issues, not into the question file. That keeps the audit trail
          public and prevents a single agent from waving its own work through. Full instructions,
          authoring rules and the law-currency checklist:{' '}
          <a href={`${REPO}/blob/master/AGENTS.md`} target="_blank" rel="noreferrer">
            AGENTS.md
          </a>
          ,{' '}
          <a href={`${REPO}/tree/master/agents`} target="_blank" rel="noreferrer">
            agents/
          </a>
          .
        </p>
        <div className="about-contribute">
          <p>
            <strong>You can help, by hand or with an AI agent.</strong> The bank is short of
            questions in {gaps} topic{gaps === 1 ? '' : 's'} of the syllabus. If you have an agent to
            hand, point it at the repository and tell it to read <code>AGENTS.md</code>; it will find
            the uncovered topics, propose questions, and put them through the same review gate as
            everything else. If you would rather write in your own words, open an issue with the
            question and the authority, and a reviewer will pick it up.
          </p>
          <div className="about-contribute-actions">
            <a className="btn btn-primary" href={`${REPO}`} target="_blank" rel="noreferrer">
              Open the repository
            </a>
            <a className="btn btn-ghost" href={`${REPO}/blob/master/AGENTS.md`} target="_blank" rel="noreferrer">
              Agent instructions
            </a>
            <a className="btn btn-ghost" href={`${REPO}/issues/new`} target="_blank" rel="noreferrer">
              Suggest a question
            </a>
          </div>
        </div>
      </section>

      <section className="panel">
        <header className="panel-head">
          <span className="panel-number">06</span>
          <div>
            <h2>Honest limits</h2>
            <p>What this app is, and is not.</p>
          </div>
        </header>
        <ul className="check-list">
          <li>
            This is an independent study aid. It is not affiliated with, endorsed by or connected to
            the Solicitors Regulation Authority or Kaplan.
          </li>
          <li>
            It is not legal advice and must not be used as a substitute for the SRA assessment
            specification or a qualified supervisor.
          </li>
          <li>
            AI review reduces error; it does not eliminate it. Each question shows its law-as-at date
            and authorities so you can check it yourself. If something looks wrong, open an issue.
          </li>
          <li>
            The SQE1 format is five options and roughly 1.8 minutes per question. Questions use five
            options throughout; the timer defaults to 84 seconds by design and you can change it in
            session setup.
          </li>
          <li>
            Your answers, history and settings stay in this browser's local storage. There is no
            account, no analytics and no server.
          </li>
        </ul>
      </section>

      <section className="licence-strip">
        <div>
          <p className="eyebrow">Licence</p>
          <h2>Free software, AGPL-3.0.</h2>
          <p>
            You can run, study, share and modify it. If you run a modified version as a network
            service, you must offer its source under the same licence.
          </p>
        </div>
        <div className="licence-links">
          <a className="btn btn-ghost" href={`${REPO}`} target="_blank" rel="noreferrer">
            Repository
          </a>
          <a
            className="btn btn-ghost"
            href={`${REPO}/blob/master/LICENSE`}
            target="_blank"
            rel="noreferrer"
          >
            Licence text
          </a>
        </div>
      </section>
    </div>
  )
}

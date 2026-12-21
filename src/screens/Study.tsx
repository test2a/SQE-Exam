import { useEffect, useMemo, useState } from 'react'
import type { FlkId, Question, Scope, Taxonomy } from '../lib/types'
import {
  TOOL_TYPE_LABELS,
  TOOL_TYPE_ORDER,
  sortToolsForTopic,
  subjectStudySummary,
  toolsByTopic,
  type ChartTool,
  type FlashcardsTool,
  type FlowchartTool,
  type GuideTool,
  type StudyTool,
  type StudyToolType,
  type StudyToolsFile,
} from '../lib/study'
import { navigate, queryParam } from '../lib/router'

function lawDate(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function countQuestions(questions: Question[], flk: FlkId, subject: string, topic?: string): number {
  return questions.filter(
    (q) => q.flk === flk && q.subject === subject && (topic === undefined || q.topics.includes(topic)),
  ).length
}

export function Study({
  taxonomy,
  study,
  questions,
  flkId,
  subjectId,
  topicId,
  query,
  onStart,
}: {
  taxonomy: Taxonomy
  study: StudyToolsFile
  questions: Question[]
  flkId?: string
  subjectId?: string
  topicId?: string
  query?: string
  onStart: (scope: Scope, count: number) => void
}) {
  const flk = taxonomy.flks.find((f) => f.id === flkId)
  const subject = flk?.subjects.find((s) => s.id === subjectId)
  const topic = subject?.topics.find((t) => t.id === topicId)

  if (flkId && subjectId && topicId) {
    if (!flk || !subject || !topic) {
      return <StudyMissing label="Topic not found" backTo="/study" backLabel="Back to study" />
    }
    return (
      <TopicStudy
        study={study}
        questions={questions}
        flk={flk}
        subject={subject}
        topic={topic}
        selectedToolId={queryParam(query ?? '', 'tool')}
        onStart={onStart}
      />
    )
  }

  if (flkId && subjectId) {
    if (!flk || !subject) {
      return <StudyMissing label="Subject not found" backTo="/study" backLabel="Back to study" />
    }
    return (
      <SubjectStudy
        taxonomy={taxonomy}
        study={study}
        questions={questions}
        flk={flk}
        subject={subject}
        onStart={onStart}
      />
    )
  }

  return (
    <StudyHome
      taxonomy={taxonomy}
      study={study}
      questions={questions}
      onStart={onStart}
    />
  )
}

function StudyMissing({ label, backTo, backLabel }: { label: string; backTo: string; backLabel: string }) {
  return (
    <div className="stack page-narrow">
      <div className="page-head">
        <div>
          <p className="eyebrow">Study helper</p>
          <h1>{label}</h1>
          <p className="lede">The subject or topic in this link is not in the current taxonomy.</p>
        </div>
      </div>
      <button className="btn btn-primary" type="button" onClick={() => navigate(backTo)}>
        {backLabel}
      </button>
    </div>
  )
}

function StudyHome({
  taxonomy,
  study,
  questions,
  onStart,
}: {
  taxonomy: Taxonomy
  study: StudyToolsFile
  questions: Question[]
  onStart: (scope: Scope, count: number) => void
}) {
  const subjects = taxonomy.flks.flatMap((flk) => flk.subjects.map((subject) => ({ flk, subject })))
  const subjectsWithTools = subjects.filter(({ flk, subject }) =>
    study.tools.some((t) => t.flk === flk.id && t.subject === subject.id),
  ).length
  const coveredTopics = new Set(study.tools.map((t) => `${t.flk}/${t.subject}/${t.topic}`)).size
  const totalTopics = subjects.reduce((sum, { subject }) => sum + subject.topics.length, 0)

  return (
    <div className="stack">
      <section className="page-head study-page-head">
        <div>
          <p className="eyebrow">Study helper</p>
          <h1>
            Learn the rule,
            <br />
            <em>then test the topic.</em>
          </h1>
          <p className="lede">
            Guides, charts, flowcharts and flashcard decks mapped to every SQE1 topic. Open a subject
            to see its topic-by-topic toolkit, then test any topic with the verified questions for
            that topic.
          </p>
        </div>
      </section>

      <div className="study-stats">
        <div className="study-stat">
          <strong>{study.tools.length}</strong>
          <span>study tools</span>
        </div>
        <div className="study-stat">
          <strong>
            {coveredTopics}
            <small>/{totalTopics}</small>
          </strong>
          <span>topics covered</span>
        </div>
        <div className="study-stat">
          <strong>
            {subjectsWithTools}
            <small>/{subjects.length}</small>
          </strong>
          <span>subjects with tools</span>
        </div>
        <div className="study-stat">
          <strong>{lawDate(study.lawAsOf)}</strong>
          <span>law stated as at</span>
        </div>
      </div>

      {taxonomy.flks.map((flk) => (
        <section className="section" key={flk.id}>
          <div className="section-head">
            <div>
              <p className="eyebrow">{flk.name}</p>
              <h2>{flk.name} subjects</h2>
            </div>
            <p className="section-note">{flk.blurb}</p>
          </div>
          <div className="flk-grid">
            {flk.subjects.map((subject) => {
              const count = countQuestions(questions, flk.id, subject.id)
              const summary = subjectStudySummary(taxonomy, study.tools, flk.id, subject.id, count)
              const tools = summary?.tools ?? 0
              const fullTopics = summary?.topicsWithAllTypes ?? 0
              return (
                <article className="flk-card study-subject-card" key={subject.id}>
                  <header className="flk-head">
                    <div>
                      <h3>{subject.name}</h3>
                      <p>{subject.topics.length} topics</p>
                    </div>
                    <div className="flk-count">
                      <strong>{tools}</strong>
                      <span>tools</span>
                    </div>
                  </header>
                  <p className="study-card-meta">
                    <strong>{count}</strong> verified question{count === 1 ? '' : 's'} ·{' '}
                    <strong>{fullTopics}</strong>/{subject.topics.length} topics with a full toolkit
                  </p>
                  <div className="study-card-actions">
                    <button
                      className="btn btn-primary btn-small"
                      type="button"
                      onClick={() => navigate(`study/${flk.id}/${subject.id}`)}
                    >
                      See topic tools
                    </button>
                    <button
                      className="btn btn-ghost btn-small"
                      type="button"
                      disabled={count === 0}
                      onClick={() =>
                        onStart({ kind: 'subject', flk: flk.id, subject: subject.id }, Math.min(20, count))
                      }
                    >
                      Test subject
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function SubjectStudy({
  taxonomy,
  study,
  questions,
  flk,
  subject,
  onStart,
}: {
  taxonomy: Taxonomy
  study: StudyToolsFile
  questions: Question[]
  flk: Taxonomy['flks'][number]
  subject: Taxonomy['flks'][number]['subjects'][number]
  onStart: (scope: Scope, count: number) => void
}) {
  const subjectQuestions = countQuestions(questions, flk.id, subject.id)
  const summary = subjectStudySummary(taxonomy, study.tools, flk.id, subject.id, subjectQuestions)

  return (
    <div className="stack">
      <div className="study-breadcrumb">
        <button className="link-button" type="button" onClick={() => navigate('study')}>
          Study helper
        </button>
        <span aria-hidden="true">/</span>
        <span>{flk.name}</span>
        <span aria-hidden="true">/</span>
        <span>{subject.name}</span>
      </div>

      <section className="page-head">
        <div>
          <p className="eyebrow">{flk.name} · {subject.name}</p>
          <h1>{subject.name}</h1>
          <p className="lede">
            Topic-by-topic study tools, followed by a topic test using the verified questions for
            that topic.
          </p>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          disabled={subjectQuestions === 0}
          onClick={() =>
            onStart(
              { kind: 'subject', flk: flk.id, subject: subject.id },
              Math.min(20, subjectQuestions),
            )
          }
        >
          Test whole subject ({subjectQuestions})
        </button>
      </section>

      <div className="study-stats study-stats-compact">
        <div className="study-stat">
          <strong>{summary?.tools ?? 0}</strong>
          <span>study tools</span>
        </div>
        <div className="study-stat">
          <strong>{subject.topics.length}</strong>
          <span>topics</span>
        </div>
        <div className="study-stat">
          <strong>{subjectQuestions}</strong>
          <span>verified questions</span>
        </div>
        <div className="study-stat">
          <strong>{lawDate(study.lawAsOf)}</strong>
          <span>law stated as at</span>
        </div>
      </div>

      <div className="study-topic-list">
        {subject.topics.map((topic, index) => {
          const topicTools = sortToolsForTopic(toolsByTopic(study.tools, flk.id, subject.id, topic.id))
          const topicQuestions = countQuestions(questions, flk.id, subject.id, topic.id)
          const counts = TOOL_TYPE_ORDER.map((type) => ({
            type,
            count: topicTools.filter((t) => t.type === type).length,
          }))
          return (
            <article className="panel study-topic-card" key={topic.id}>
              <header className="study-topic-head">
                <div className="study-topic-title">
                  <span className="panel-number">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h2>{topic.name}</h2>
                    <div className="study-badges">
                      <span className="study-badge">{topicQuestions} verified question{topicQuestions === 1 ? '' : 's'}</span>
                      {counts.map(({ type, count }) => (
                        <span className="study-badge study-badge-muted" key={type}>
                          {count} {TOOL_TYPE_LABELS[type].toLowerCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="study-topic-actions">
                  <button
                    className="btn btn-ghost btn-small"
                    type="button"
                    onClick={() => navigate(`study/${flk.id}/${subject.id}/${topic.id}`)}
                  >
                    Open topic
                  </button>
                  <button
                    className="btn btn-primary btn-small"
                    type="button"
                    disabled={topicQuestions === 0}
                    onClick={() =>
                      onStart(
                        { kind: 'topic', flk: flk.id, subject: subject.id, topic: topic.id },
                        Math.min(10, topicQuestions),
                      )
                    }
                  >
                    Test this topic ({topicQuestions})
                  </button>
                </div>
              </header>

              {topicTools.length > 0 ? (
                <div className="study-tool-chips">
                  {topicTools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      className={`study-tool-chip study-tool-chip-${tool.type}`}
                      onClick={() => navigate(`study/${flk.id}/${subject.id}/${topic.id}?tool=${tool.id}`)}
                    >
                      <span className="study-tool-chip-type">{TOOL_TYPE_LABELS[tool.type]}</span>
                      <span className="study-tool-chip-title">{tool.title}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="study-empty-note">Study tools for this topic are being prepared.</p>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function TopicStudy({
  study,
  questions,
  flk,
  subject,
  topic,
  selectedToolId,
  onStart,
}: {
  study: StudyToolsFile
  questions: Question[]
  flk: Taxonomy['flks'][number]
  subject: Taxonomy['flks'][number]['subjects'][number]
  topic: Taxonomy['flks'][number]['subjects'][number]['topics'][number]
  selectedToolId: string | null
  onStart: (scope: Scope, count: number) => void
}) {
  const topicTools = useMemo(
    () => sortToolsForTopic(toolsByTopic(study.tools, flk.id, subject.id, topic.id)),
    [study.tools, flk.id, subject.id, topic.id],
  )
  const topicQuestions = countQuestions(questions, flk.id, subject.id, topic.id)
  const [activeType, setActiveType] = useState<StudyToolType | 'all'>('all')

  useEffect(() => {
    setActiveType('all')
    if (!selectedToolId) return
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`tool-${selectedToolId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [selectedToolId, topic.id])

  const visibleTools =
    activeType === 'all' ? topicTools : topicTools.filter((tool) => tool.type === activeType)
  const presentTypes = TOOL_TYPE_ORDER.filter((type) => topicTools.some((t) => t.type === type))

  return (
    <div className="stack">
      <div className="study-breadcrumb">
        <button className="link-button" type="button" onClick={() => navigate('study')}>
          Study helper
        </button>
        <span aria-hidden="true">/</span>
        <button className="link-button" type="button" onClick={() => navigate(`study/${flk.id}`)}>
          {flk.name}
        </button>
        <span aria-hidden="true">/</span>
        <button
          className="link-button"
          type="button"
          onClick={() => navigate(`study/${flk.id}/${subject.id}`)}
        >
          {subject.name}
        </button>
        <span aria-hidden="true">/</span>
        <span>{topic.name}</span>
      </div>

      <section className="page-head">
        <div>
          <p className="eyebrow">
            {flk.name} · {subject.name}
          </p>
          <h1>{topic.name}</h1>
          <p className="lede">
            {topicTools.length} study tool{topicTools.length === 1 ? '' : 's'} · {topicQuestions}{' '}
            verified question{topicQuestions === 1 ? '' : 's'} · law stated as at{' '}
            {lawDate(study.lawAsOf)}
          </p>
        </div>
        <div className="study-head-actions">
          <button
            className="btn btn-primary"
            type="button"
            disabled={topicQuestions === 0}
            onClick={() =>
              onStart(
                { kind: 'topic', flk: flk.id, subject: subject.id, topic: topic.id },
                Math.min(10, topicQuestions),
              )
            }
          >
            Test this topic ({topicQuestions})
          </button>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => navigate(`practice/${flk.id}/${subject.id}/${topic.id}`)}
          >
            Practice setup
          </button>
        </div>
      </section>

      {presentTypes.length > 0 ? (
        <div className="segmented study-type-segmented" role="group" aria-label="Filter study tools by type">
          <button
            type="button"
            className={activeType === 'all' ? 'segment active' : 'segment'}
            aria-pressed={activeType === 'all'}
            onClick={() => setActiveType('all')}
          >
            All tools ({topicTools.length})
          </button>
          {presentTypes.map((type) => {
            const count = topicTools.filter((t) => t.type === type).length
            return (
              <button
                key={type}
                type="button"
                className={activeType === type ? 'segment active' : 'segment'}
                aria-pressed={activeType === type}
                onClick={() => setActiveType(type)}
              >
                {TOOL_TYPE_LABELS[type]} ({count})
              </button>
            )
          })}
        </div>
      ) : null}

      {topicTools.length === 0 ? (
        <div className="callout callout-warning">
          <strong>No study tools for this topic yet.</strong>
          <p>You can still test the topic with its verified questions.</p>
        </div>
      ) : (
        <div className="study-tools">
          {visibleTools.map((tool) => (
            <StudyToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  )
}

function StudyToolCard({ tool }: { tool: StudyTool }) {
  return (
    <article className={`study-tool study-tool-${tool.type}`} id={`tool-${tool.id}`}>
      <header className="study-tool-head">
        <div>
          <div className="study-tool-eyebrow">
            <span className={`study-tool-type study-tool-type-${tool.type}`}>
              {TOOL_TYPE_LABELS[tool.type]}
            </span>
            <span className="study-tool-difficulty">{tool.difficulty}</span>
            <span className="study-tool-law">Law as at {lawDate(tool.lawAsOf)}</span>
          </div>
          <h2>{tool.title}</h2>
          <p className="study-tool-summary">{tool.summary}</p>
        </div>
      </header>

      <div className="study-tool-body">
        {tool.type === 'guide' ? <GuideContent tool={tool} /> : null}
        {tool.type === 'chart' ? <ChartContent tool={tool} /> : null}
        {tool.type === 'flowchart' ? <FlowchartContent tool={tool} /> : null}
        {tool.type === 'flashcards' ? <FlashcardsContent tool={tool} /> : null}
      </div>

      {tool.authorities.length > 0 ? (
        <footer className="study-tool-foot">
          <span className="study-tool-foot-label">Authorities</span>
          <ul className="study-authorities">
            {tool.authorities.map((authority, index) => (
              <li key={`${authority.cite}-${index}`}>
                <span className="study-authority-type">{authority.type}</span>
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
        </footer>
      ) : null}
    </article>
  )
}

function GuideContent({ tool }: { tool: GuideTool }) {
  return (
    <div className="study-guide">
      {tool.content.sections.map((section, index) => (
        <div className="study-guide-section" key={`${section.heading}-${index}`}>
          <h3>{section.heading}</h3>
          <p>{section.body}</p>
        </div>
      ))}
    </div>
  )
}

function ChartContent({ tool }: { tool: ChartTool }) {
  return (
    <div className="study-chart">
      <div className="study-table-wrap">
        <table className="study-table">
          <thead>
            <tr>
              {tool.content.columns.map((column, index) => (
                <th key={`${column}-${index}`} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tool.content.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tool.content.note ? <p className="study-chart-note">{tool.content.note}</p> : null}
    </div>
  )
}

function FlowchartContent({ tool }: { tool: FlowchartTool }) {
  return (
    <ol className="study-flow">
      {tool.content.steps.map((step, index) => (
        <li className="study-flow-step" key={`${step.title}-${index}`}>
          <span className="study-flow-num" aria-hidden="true">
            {index + 1}
          </span>
          <div className="study-flow-body">
            <h3>{step.title}</h3>
            <p>{step.detail}</p>
            {step.branches && step.branches.length > 0 ? (
              <ul className="study-flow-branches">
                {step.branches.map((branch, branchIndex) => (
                  <li key={branchIndex}>{branch}</li>
                ))}
              </ul>
            ) : null}
          </div>
          {index < tool.content.steps.length - 1 ? (
            <span className="study-flow-arrow" aria-hidden="true">
              &#8595;
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

function FlashcardsContent({ tool }: { tool: FlashcardsTool }) {
  const cards = tool.content.cards
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    setIndex(0)
    setRevealed(false)
  }, [tool.id])

  const card = cards[index] ?? cards[0]
  if (!card) return null

  return (
    <div className="study-flashcards">
      <div className="study-flashcard-meta">
        Card {index + 1} of {cards.length}
      </div>
      <button
        type="button"
        className={revealed ? 'study-flashcard-card revealed' : 'study-flashcard-card'}
        aria-pressed={revealed}
        onClick={() => setRevealed((value) => !value)}
      >
        <span className="study-flashcard-label">{revealed ? 'Answer' : 'Prompt'}</span>
        <span className="study-flashcard-text">{revealed ? card.back : card.front}</span>
        <span className="study-flashcard-hint">
          {revealed ? 'Click to hide the answer' : 'Click to reveal the answer'}
        </span>
      </button>
      <div className="study-flashcard-controls">
        <button
          className="btn btn-small btn-ghost"
          type="button"
          disabled={index === 0}
          onClick={() => {
            setIndex((i) => Math.max(0, i - 1))
            setRevealed(false)
          }}
        >
          Previous card
        </button>
        <button
          className="btn btn-small btn-ghost"
          type="button"
          disabled={index >= cards.length - 1}
          onClick={() => {
            setIndex((i) => Math.min(cards.length - 1, i + 1))
            setRevealed(false)
          }}
        >
          Next card
        </button>
      </div>
    </div>
  )
}

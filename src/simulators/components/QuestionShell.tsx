import { useMemo, useState } from 'react'
import type { SimulatorQuestion } from '../../lib/simulatorQuestions'
import './questionShell.css'

/**
 * The practice question shared by every simulator.
 *
 * One component so the three simulators ask questions the same way and teach the same way. The
 * difference from a plain quiz is what happens after "Check answer": the chosen option is graded on
 * its own, the reader is told exactly what their option asserted and where that assertion fails, the
 * four other options are marked with the reason each one is wrong, and the approved reasoning is
 * available as the worked method rather than presented as the only prose in the room.
 */

export interface StepNote {
  /** What the option asserts, in the annotator's words. Falls back to the option's first clause. */
  step: string
  /** The annotation's one-line evaluation against the scenario's facts. */
  verdict?: string
  /** Figures the step produces, shown separately from the prose. */
  figures?: string
}

export type StepNotes = Record<string, StepNote>

interface QuestionShellProps {
  question: SimulatorQuestion
  /** Optional annotations for the options, keyed by option letter. */
  notes?: StepNotes
  /** A scenario identifier, so two scenarios open at once do not share radio groups. */
  name: string
  /** Shown above the question: which scenario it belongs to. */
  context?: string
  /** Called when the reader checks an answer, so a scenario's own task list can mark it done. */
  onCheck?: () => void
}

function firstClause(text: string): string {
  const comma = text.indexOf(', ')
  if (comma > 24) return text.slice(0, comma)
  const stop = text.indexOf('. ')
  return stop === -1 ? text.replace(/\.$/, '') : text.slice(0, stop)
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

export function QuestionShell({ question, notes, name, context, onCheck }: QuestionShellProps) {
  const [choice, setChoice] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)

  const correct = choice === question.answer
  const steps = useMemo(
    () =>
      question.options.map((option) => {
        const note = notes?.[option.key]
        const step = note?.step ?? firstClause(option.text)
        const remainder = option.text.startsWith(step) ? option.text.slice(step.length).replace(/^[,\s.;]+/, '') : ''
        return {
          ...option,
          step,
          remainder,
          isAnswer: option.key === question.answer,
          verdict: note?.verdict,
          figures: note?.figures,
          why: option.key === question.answer ? '' : (question.whyWrong?.[option.key] ?? ''),
        }
      }),
    [question, notes],
  )

  return (
    <div className="qs">
      <div className="qs-head">
        <div>
          <p className="qs-label">Practice question{context ? ` · ${context}` : ''}</p>
          <p className="qs-meta">{question.id} · law as at {question.lawAsOf}</p>
        </div>
        <span className={`sim-badge ${question.verified ? 'good' : 'warn'}`}>
          {question.verified ? 'From the verified bank' : 'In review — not yet in the question bank'}
        </span>
      </div>

      <p className="qs-stem">{question.stem}</p>

      <fieldset className="qs-choice">
        <legend className="sim-note">Choose one option. Nothing is marked until you check.</legend>
        {steps.map((option) => {
          const state = !checked
            ? 'idle'
            : option.isAnswer
              ? 'right'
              : option.key === choice
                ? 'picked-wrong'
                : 'other'
          return (
            <label key={option.key} className={`qs-option qs-${state}`}>
              <input
                type="radio"
                name={name}
                checked={choice === option.key}
                onChange={() => setChoice(option.key)}
                disabled={checked}
              />
              <span className="qs-option-body">
                <span className="qs-option-text">
                  <strong>{option.key}.</strong> {option.text}
                </span>
                {checked && (
                  <span className="qs-option-note">
                    {option.isAnswer && <span className="sim-badge good">The approved answer</span>}
                    {option.key === choice && !option.isAnswer && <span className="sim-badge bad">Your choice</span>}
                    {option.verdict && <span className="qs-verdict">{option.verdict}</span>}
                    {option.figures && <span className="qs-figures">{option.figures}</span>}
                    {option.why && <span className="qs-why">{option.why}</span>}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </fieldset>

      {!checked ? (
        <button type="button" className="sim-button primary" disabled={!choice} onClick={() => {
          setChecked(true)
          onCheck?.()
        }}>
          Check answer
        </button>
      ) : (
        <div className="qs-result" aria-live="polite">
          <p className={`qs-headline ${correct ? 'right' : 'wrong'}`}>
            {correct
              ? 'Correct — and here is why the other four fail.'
              : `Not quite. You chose ${choice}; the approved answer is ${question.answer}.`}
          </p>

          {choice && !correct && (
            <section className="qs-card qs-card-why">
              <h4>Where your answer went wrong</h4>
              <p className="qs-card-step">{steps.find((option) => option.key === choice)?.step}</p>
              <p>{question.whyWrong?.[choice] ?? 'The approved reasoning below sets out the correct method.'}</p>
            </section>
          )}

          <section className="qs-card">
            <h4>The approved method</h4>
            <ol className="qs-method">
              {sentences(question.reasoning).map((sentence) => <li key={sentence}>{sentence}</li>)}
            </ol>
          </section>

          <section className="qs-card">
            <h4>Why each other answer is wrong</h4>
            <ul className="qs-wrong-list">
              {steps.filter((option) => !option.isAnswer).map((option) => (
                <li key={option.key} className={option.key === choice ? 'qs-your-pick' : ''}>
                  <strong>{option.key}</strong>
                  <span className="qs-wrong-step">{option.step}</span>
                  {option.figures && <span className="qs-figures">{option.figures}</span>}
                  <span>{option.why}</span>
                </li>
              ))}
            </ul>
          </section>

          <button
            type="button"
            className="sim-button"
            onClick={() => {
              setChecked(false)
              setChoice(null)
            }}
          >
            Try the question again
          </button>
        </div>
      )}
    </div>
  )
}

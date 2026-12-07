/* The model shared by every subject library and the renderer. */

export type Flk = 'FLK1' | 'FLK2'

export type SubjectId =
  | 'dispute-resolution'
  | 'property-practice'
  | 'solicitors-accounts'
  | 'income-tax'
  | 'wills-and-estates'
  | 'contract'

export type EventKind = 'start' | 'step' | 'deadline' | 'goal'

/**
 * A public source for an event. `url` is optional only for a fact or a
 * contractual term that has no public page; every statutory deadline carries
 * one. The checked date is always shown.
 */
export interface TimelineSource {
  label: string
  short: string
  url?: string
  checkedOn: string
  note: string
}

/** A number, or the name of a numeric input supplied by a binding. */
export type NumericInput = number | string

/**
 * A date expression. `from` names an input or an earlier event. Operations run
 * in the order years, months, days, working days, then the subtractions.
 */
export interface WhenExpression {
  from: string
  addYears?: NumericInput
  addMonths?: NumericInput
  addDays?: NumericInput
  addWorkingDays?: NumericInput
  minusDays?: NumericInput
  minusWorkingDays?: NumericInput
  /**
   * For a working-day count: leave the `from` day out and count the next
   * working day as day 1. Defaults to true, which is how the Standard
   * Conditions of Sale and the Land Registration Rules count.
   */
  excludeStartDay?: boolean
}

export interface LibraryEvent {
  id: string
  title: string
  /** Plain-English context shown under the title. */
  detail: string
  kind: EventKind
  when: WhenExpression
  /** Input keys that must be supplied for this event to apply. */
  requires: string[]
  /** An event that only happens in some matters; enabled by the binding. */
  optional?: boolean
  rule: string
  source: TimelineSource
  /** The consequence to show when this is the next step. */
  then?: string
  /** An optional related bank question. */
  questionId?: string
}

export interface SubjectLibrary {
  subject: SubjectId
  title: string
  flk: Flk
  events: LibraryEvent[]
}

export type InputValue = string | number | boolean
export type Inputs = Record<string, InputValue>

/** Layer 2: the small part a question contributes to a subject library. */
export interface QuestionBinding {
  questionId: string
  subject: SubjectId
  inputs: Inputs
  /** Optional event ids the binding switches on. */
  optionalEvents?: string[]
  /** A flag for the question card where the bank question and the library disagree. */
  note?: string
}

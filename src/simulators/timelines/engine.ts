import { BANK_HOLIDAYS } from './bankHolidays'
import type {
  EventKind,
  Inputs,
  LibraryEvent,
  NumericInput,
  QuestionBinding,
  SubjectLibrary,
  WhenExpression,
} from './types'

/* ------------------------------------------------------------------ */
/* Dates. Integer days, UTC midnights, no date library.               */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000
const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const BANK_HOLIDAY_NAMES = new Map(
  BANK_HOLIDAYS.map((holiday) => [holiday.date, holiday.name]),
)

export function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toIso(parseIso(value)) === value
}

export function addDays(iso: string, days: number): string {
  const date = parseIso(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}

export function addMonths(iso: string, months: number): string {
  const date = parseIso(iso)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return toIso(date)
}

export function addYears(iso: string, years: number): string {
  return addMonths(iso, years * 12)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / DAY_MS)
}

export function formatDate(iso: string): string {
  const date = parseIso(iso)
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${
    MONTHS[date.getUTCMonth()]
  } ${date.getUTCFullYear()}`
}

export function formatShort(iso: string): string {
  const date = parseIso(iso)
  return `${WEEKDAYS[date.getUTCDay()].slice(0, 3)} ${date.getUTCDate()} ${
    MONTHS[date.getUTCMonth()].slice(0, 3)
  } ${date.getUTCFullYear()}`
}

export function daysWord(days: number): string {
  return days === 1 ? 'day' : 'days'
}

export function midpointDate(a: string, b: string): string {
  const span = daysBetween(a, b)
  return addDays(a, Math.floor(span / 2))
}

/* ------------------------------------------------------------------ */
/* Working days. Weekends and England and Wales bank holidays.        */
/* ------------------------------------------------------------------ */

export function isWeekend(iso: string): boolean {
  const day = parseIso(iso).getUTCDay()
  return day === 0 || day === 6
}

export function isWorkingDay(iso: string): boolean {
  return !isWeekend(iso) && !BANK_HOLIDAY_NAMES.has(iso)
}

/**
 * Add working days. With `excludeStartDay` true (the default), the start day
 * is not counted and the next working day is day 1.
 */
export function addWorkingDays(
  iso: string,
  days: number,
  excludeStartDay = true,
): string {
  if (days === 0) return iso
  const step = days > 0 ? 1 : -1
  let remaining = Math.abs(days)
  let cursor = iso

  if (!excludeStartDay && isWorkingDay(cursor)) {
    remaining -= 1
  }

  while (remaining > 0) {
    cursor = addDays(cursor, step)
    if (isWorkingDay(cursor)) remaining -= 1
  }

  return cursor
}

/** Working days after `from` up to and including `to`; negative if earlier. */
export function workingDaysBetween(from: string, to: string): number {
  const backwards = daysBetween(from, to) < 0
  const start = backwards ? to : from
  const end = backwards ? from : to
  let cursor = start
  let count = 0
  while (cursor < end) {
    cursor = addDays(cursor, 1)
    if (isWorkingDay(cursor)) count += 1
  }
  return backwards ? -count : count
}

export function bankHolidaysBetween(from: string, to: string): string[] {
  const backwards = daysBetween(from, to) < 0
  let cursor = backwards ? to : from
  const end = backwards ? from : to
  const found: string[] = []
  while (cursor < end) {
    cursor = addDays(cursor, 1)
    if (BANK_HOLIDAY_NAMES.has(cursor)) found.push(cursor)
  }
  return found
}

export function bankHolidayName(iso: string): string | undefined {
  return BANK_HOLIDAY_NAMES.get(iso)
}

/* ------------------------------------------------------------------ */
/* Instantiation.                                                     */
/* ------------------------------------------------------------------ */

export interface ResolvedEvent extends LibraryEvent {
  date: string
  /** The arithmetic, derived from the `when` expression. */
  calc: string
  /** Set when the date comes from a working-day count. */
  workingFrom?: {
    date: string
    days: number
    excludeStartDay: boolean
  }
}

export interface InstantiatedTimeline {
  binding: QuestionBinding
  library: SubjectLibrary
  events: ResolvedEvent[]
  errors: string[]
}

const KIND_RANK: Record<EventKind, number> = {
  start: 0,
  step: 1,
  deadline: 2,
  goal: 3,
}

class DropEvent extends Error {}

function resolveNumber(
  value: NumericInput | undefined,
  inputs: Inputs,
  eventId: string,
  field: string,
): number | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Event "${eventId}": ${field} is not a finite number.`)
    }
    return value
  }
  const input = inputs[value]
  if (typeof input === 'number' && Number.isFinite(input)) return input
  throw new Error(
    `Event "${eventId}": ${field} names "${value}", which is not a numeric input supplied by the binding.`,
  )
}

interface AppliedWhen {
  date: string
  calc: string
  workingFrom?: ResolvedEvent['workingFrom']
}

function applyWhen(
  base: string,
  when: WhenExpression,
  inputs: Inputs,
  eventId: string,
): AppliedWhen {
  let date = base
  const additions: string[] = []
  const subtractions: string[] = []
  let workingFrom: ResolvedEvent['workingFrom']

  const years = resolveNumber(when.addYears, inputs, eventId, 'addYears')
  if (years !== undefined) {
    date = addYears(date, years)
    additions.push(`${years} ${years === 1 ? 'year' : 'years'}`)
  }

  const months = resolveNumber(when.addMonths, inputs, eventId, 'addMonths')
  if (months !== undefined) {
    date = addMonths(date, months)
    additions.push(`${months} ${months === 1 ? 'month' : 'months'}`)
  }

  const days = resolveNumber(when.addDays, inputs, eventId, 'addDays')
  if (days !== undefined) {
    date = addDays(date, days)
    additions.push(`${days} ${daysWord(days)}`)
  }

  if (when.addWorkingDays !== undefined) {
    const workingDays = resolveNumber(
      when.addWorkingDays,
      inputs,
      eventId,
      'addWorkingDays',
    ) as number
    const excludeStartDay = when.excludeStartDay ?? true
    const startedAt = date
    date = addWorkingDays(date, workingDays, excludeStartDay)
    additions.push(
      `${workingDays} working ${daysWord(workingDays)}`,
    )
    workingFrom = { date: startedAt, days: workingDays, excludeStartDay }
  }

  const minusDays = resolveNumber(
    when.minusDays,
    inputs,
    eventId,
    'minusDays',
  )
  if (minusDays !== undefined) {
    date = addDays(date, -minusDays)
    subtractions.push(`${minusDays} ${daysWord(minusDays)}`)
  }

  if (when.minusWorkingDays !== undefined) {
    const minusWorkingDays = resolveNumber(
      when.minusWorkingDays,
      inputs,
      eventId,
      'minusWorkingDays',
    ) as number
    const excludeStartDay = when.excludeStartDay ?? true
    date = addWorkingDays(date, -minusWorkingDays, excludeStartDay)
    subtractions.push(
      `${minusWorkingDays} working ${daysWord(minusWorkingDays)}`,
    )
  }

  const hasArithmetic = additions.length > 0 || subtractions.length > 0
  const addText = additions.length > 0 ? additions.join(' and ') : ''
  const subText =
    subtractions.length > 0 ? `less ${subtractions.join(' and ')}` : ''
  const movement = [addText, subText].filter(Boolean).join(', ')
  const calc = hasArithmetic
    ? `${movement} from ${formatDate(base)} gives ${formatDate(date)}.`
    : `Date: ${formatDate(base)}.`

  if (when.addWorkingDays !== undefined && workingFrom) {
    const holidays = bankHolidaysBetween(workingFrom.date, date)
    const exclusion = workingFrom.excludeStartDay
      ? 'The start day is not counted; the next working day is day 1.'
      : 'The start day is counted if it is a working day.'
    const holidayText =
      holidays.length === 0
        ? 'No bank holiday falls in the period.'
        : `Bank ${holidays.length === 1 ? 'holiday' : 'holidays'} excluded: ${holidays
            .map(
              (holiday) =>
                `${formatDate(holiday)} (${bankHolidayName(holiday) ?? 'bank holiday'})`,
            )
            .join('; ')}.`
    return {
      date,
      calc: `${calc} ${exclusion} Weekends are excluded. ${holidayText}`,
      workingFrom,
    }
  }

  return { date, calc, workingFrom }
}

export function instantiate(
  binding: QuestionBinding,
  library: SubjectLibrary,
  inputs: Inputs,
): InstantiatedTimeline {
  const errors: string[] = []
  const eventMap = new Map(library.events.map((event) => [event.id, event]))
  const order = new Map(library.events.map((event, index) => [event.id, index]))
  const optionalSet = new Set(binding.optionalEvents ?? [])
  const memo = new Map<string, ResolvedEvent | null>()
  const stack = new Set<string>()

  function resolveFrom(from: string, eventId: string): string {
    if (isIsoDate(from)) return from

    const referenced = eventMap.get(from)
    if (referenced) {
      const resolved = resolveEvent(referenced)
      if (!resolved) throw new DropEvent()
      return resolved.date
    }

    if (from in inputs) {
      const value = inputs[from]
      if (typeof value === 'string' && isIsoDate(value)) return value
      throw new Error(
        `Event "${eventId}": input "${from}" must be an ISO date (YYYY-MM-DD).`,
      )
    }

    throw new Error(
      `Event "${eventId}" refers to "${from}", which is neither an input nor an event in the ${library.title} library.`,
    )
  }

  function resolveEvent(event: LibraryEvent): ResolvedEvent | null {
    if (memo.has(event.id)) return memo.get(event.id) ?? null
    if (stack.has(event.id)) {
      throw new Error(`Event "${event.id}" is part of a circular date reference.`)
    }

    stack.add(event.id)
    try {
      if (event.optional && !optionalSet.has(event.id)) {
        memo.set(event.id, null)
        return null
      }

      for (const key of event.requires) {
        if (!(key in inputs)) {
          memo.set(event.id, null)
          return null
        }
      }

      const base = resolveFrom(event.when.from, event.id)
      const applied = applyWhen(base, event.when, inputs, event.id)
      const resolved: ResolvedEvent = {
        ...event,
        date: applied.date,
        calc: applied.calc,
        workingFrom: applied.workingFrom,
      }
      memo.set(event.id, resolved)
      return resolved
    } catch (error) {
      if (error instanceof DropEvent) {
        memo.set(event.id, null)
        return null
      }
      throw error
    } finally {
      stack.delete(event.id)
    }
  }

  const events: ResolvedEvent[] = []
  for (const event of library.events) {
    try {
      const resolved = resolveEvent(event)
      if (resolved) events.push(resolved)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (!errors.includes(message)) errors.push(message)
    }
  }

  events.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
      (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
  )

  return { binding, library, events, errors }
}

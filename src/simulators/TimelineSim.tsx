import { useMemo, useState } from 'react'
import { simulatorQuestion } from '../lib/simulatorQuestions'
import './timeline.css'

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

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function addDays(iso: string, days: number): string {
  const date = parseIso(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}

function addMonths(iso: string, months: number): string {
  const date = parseIso(iso)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return toIso(date)
}

function addYears(iso: string, years: number): string {
  return addMonths(iso, years * 12)
}

function daysBetween(from: string, to: string): number {
  return Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / DAY_MS)
}

function formatDate(iso: string): string {
  const date = parseIso(iso)
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

function formatShort(iso: string): string {
  const date = parseIso(iso)
  return `${WEEKDAYS[date.getUTCDay()].slice(0, 3)} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCFullYear()}`
}

function daysWord(days: number): string {
  return days === 1 ? 'day' : 'days'
}

/* ------------------------------------------------------------------ */
/* Bank holidays. England and Wales, 2026 and 2027.                   */
/* Source: GOV.UK, https://www.gov.uk/bank-holidays, read 7 Dec 2026. */
/* Standard Conditions of Sale 1.1.1(m) defines a working day as a    */
/* Monday-Friday day that is not Christmas Day, Good Friday or a      */
/* statutory bank holiday.                                            */
/* ------------------------------------------------------------------ */

const BANK_HOLIDAYS: Record<string, string> = {
  '2026-01-01': "New Year's Day",
  '2026-04-03': 'Good Friday',
  '2026-04-06': 'Easter Monday',
  '2026-05-04': 'Early May bank holiday',
  '2026-05-25': 'Spring bank holiday',
  '2026-08-31': 'Summer bank holiday',
  '2026-12-25': 'Christmas Day',
  '2026-12-28': 'Boxing Day (substitute day)',
  '2027-01-01': "New Year's Day",
  '2027-03-26': 'Good Friday',
  '2027-03-29': 'Easter Monday',
  '2027-05-03': 'Early May bank holiday',
  '2027-05-31': 'Spring bank holiday',
  '2027-08-30': 'Summer bank holiday',
  '2027-12-27': 'Christmas Day (substitute day)',
  '2027-12-28': 'Boxing Day (substitute day)',
}

function isWeekend(iso: string): boolean {
  const day = parseIso(iso).getUTCDay()
  return day === 0 || day === 6
}

function isWorkingDay(iso: string): boolean {
  return !isWeekend(iso) && !(iso in BANK_HOLIDAYS)
}

/** Add working days after `from`, excluding the start day. */
function addWorkingDays(from: string, days: number): string {
  let cursor = from
  let counted = 0
  while (counted < days) {
    cursor = addDays(cursor, 1)
    if (isWorkingDay(cursor)) counted += 1
  }
  return cursor
}

/** Working days after `from` up to and including `to`. Negative if `to` is earlier. */
function workingDaysBetween(from: string, to: string): number {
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

function bankHolidaysBetween(from: string, to: string): string[] {
  const found: string[] = []
  let cursor = from
  while (cursor < to) {
    cursor = addDays(cursor, 1)
    if (cursor in BANK_HOLIDAYS) found.push(cursor)
  }
  return found
}

function workingNote(from: string, days: number): string {
  const to = addWorkingDays(from, days)
  const holidays = bankHolidaysBetween(from, to)
  const excluded = holidays.length
    ? ` Bank ${holidays.length === 1 ? 'holiday' : 'holidays'} excluded: ${holidays
        .map((holiday) => `${formatDate(holiday)} (${BANK_HOLIDAYS[holiday]})`)
        .join('; ')}.`
    : ' No bank holiday falls in the period.'
  return `${days} working days after ${formatDate(from)}, counting the next working day as day 1, gives ${formatDate(to)}. Weekends are excluded.${excluded}`
}

/* ------------------------------------------------------------------ */
/* Sources. Every milestone links to at least one.                    */
/* ------------------------------------------------------------------ */

const CHECKED_LABEL = '7 December 2026'

const SOURCES = {
  scs: {
    label:
      'Standard Conditions of Sale (Fifth Edition, 2018 Revision), conditions 6.1.1, 6.8.1, 6.8.2 and 7.4.2',
    short: 'Standard Conditions of Sale (5th ed, 2018 revision)',
    url: 'https://www.lawsociety.org.uk/topics/property/standard-conditions-of-sale',
    note: 'Condition text checked against the published 2018 revision. The Law Society page may block automated access.',
  },
  bankHolidays: {
    label: 'GOV.UK, UK bank holidays: England and Wales, 2026 and 2027',
    short: 'GOV.UK bank holidays (England and Wales)',
    url: 'https://www.gov.uk/bank-holidays',
    note: 'Lists read on 7 December 2026. A working day excludes weekends and these bank holidays.',
  },
  fa2003: {
    label: 'Finance Act 2003, s 76 (duty to deliver a land transaction return)',
    short: 'Finance Act 2003, s 76',
    url: 'https://www.legislation.gov.uk/ukpga/2003/14/section/76',
    note: 'The return must be delivered before the end of 14 days after the effective date. Text read with HMRC SDLTM50100; legislation.gov.uk may block automated access.',
  },
  hmrcSdlt: {
    label: 'HMRC, Stamp Duty Land Tax Manual SDLTM50100',
    short: 'HMRC SDLTM50100',
    url: 'https://www.gov.uk/hmrc-internal-manuals/stamp-duty-land-tax-manual/sdltm50100',
    note: 'Confirms the 14 days begin on the day after the effective date of the transaction.',
  },
  lrr: {
    label: 'Land Registration Rules 2003, rules 131 and 147 (priority period and official search)',
    short: 'Land Registration Rules 2003, r 131',
    url: 'https://www.legislation.gov.uk/uksi/2003/1417/article/131',
    note: 'The priority period ends at midnight at the end of the 30th working day after the day the search is entered on the day list. legislation.gov.uk may block automated access.',
  },
  pg12: {
    label: 'HM Land Registry, Practice guide 12: official searches',
    short: 'HMLR Practice guide 12',
    url: 'https://www.gov.uk/government/publications/official-searches-and-outline-applications/practice-guide-12-official-searches-and-outline-applications',
    note: 'Explains the 30-working-day priority period and the noon cut-off on the last day.',
  },
  la1980: {
    label: 'Limitation Act 1980, sections 11 and 14',
    short: 'Limitation Act 1980, s 11',
    url: 'https://www.legislation.gov.uk/ukpga/1980/58/section/11',
    note: 'Three years from accrual or, if later, the date of knowledge. The text is confirmed by the accepted rule limitation-personal-injury-three-years; legislation.gov.uk may block automated access.',
  },
  papPi: {
    label: 'Pre-Action Protocol for Personal Injury Claims, paragraphs 1.6, 6.2 and 6.3',
    short: 'Pre-Action Protocol for Personal Injury Claims',
    url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/protocol/prot_pic',
    note: 'Paragraph 1.6 recommends three months but does not stop time; paragraph 6.2 gives 21 days to acknowledge; paragraph 6.3 gives three months from acknowledgment to respond.',
  },
  ipfda: {
    label: 'Inheritance (Provision for Family and Dependants) Act 1975, section 4',
    short: 'Inheritance Act 1975, s 4',
    url: 'https://www.legislation.gov.uk/ukpga/1975/63/section/4',
    note: 'Six months from the date representation is first taken out, unless the court permits a later application. legislation.gov.uk may block automated access.',
  },
} as const

type SourceId = keyof typeof SOURCES

/* ------------------------------------------------------------------ */
/* Data model.                                                        */
/* ------------------------------------------------------------------ */

type MilestoneKind = 'past' | 'action' | 'deadline' | 'goal'

const KIND_RANK: Record<MilestoneKind, number> = {
  past: 0,
  action: 1,
  deadline: 2,
  goal: 3,
}

interface WorkingCalc {
  from: string
  days: number
}

interface Milestone {
  date: string
  title: string
  rule: string
  kind: MilestoneKind
  sourceIds: SourceId[]
  calc?: string
  /** Plain-English consequence to show when this is the next step. */
  then?: string
  /** Set when the date is produced by a working-day count. */
  working?: WorkingCalc
  questionId?: string
}

interface Jump {
  label: string
  date: string
}

interface Scenario {
  id: string
  title: string
  subject: string
  goal: string
  facts: string
  defaultToday: string
  jumps: Jump[]
  milestones: Milestone[]
  questionId?: string
}

/* ------------------------------------------------------------------ */
/* Scenario dates, computed from the anchors the question gives.      */
/* ------------------------------------------------------------------ */

const S1_EXCHANGE = '2026-10-05'
const S1_COMPLETION = addWorkingDays(S1_EXCHANGE, 20)
const S1_NOTICE = '2026-11-09'
const S1_NOTICE_END = addWorkingDays(S1_NOTICE, 10)

const S2_SEARCH = '2027-01-04'
const S2_COMPLETION = '2027-01-15'
const S2_SDLT = addDays(S2_COMPLETION, 14)
const S2_PRIORITY_END = addWorkingDays(S2_SEARCH, 30)

const S3_ACCIDENT = '2024-03-01'
const S3_LETTER = '2026-09-15'
const S3_ACK = addDays(S3_LETTER, 21)
const S3_RESPONSE = addMonths(S3_ACK, 3)
const S3_LIMITATION = addYears(S3_ACCIDENT, 3)

const S4_DEATH = '2026-05-12'
const S4_GRANT = '2026-11-12'
const S4_DEADLINE = addMonths(S4_GRANT, 6)

const SCENARIOS: Scenario[] = [
  {
    id: 'completion-notice',
    title: 'Completion and the notice to complete',
    subject: 'Property practice · FLK2',
    goal: 'Complete the purchase of the house.',
    facts:
      'Contracts were exchanged on 5 October 2026 on the Standard Conditions of Sale (Fifth Edition, 2018 Revision). Completion was therefore due 20 working days later. The buyer’s mortgage money was delayed, so the seller served a notice to complete on 9 November 2026.',
    defaultToday: '2026-10-15',
    jumps: [
      { label: 'Day after exchange', date: '2026-10-06' },
      { label: 'Completion day', date: S1_COMPLETION },
      { label: 'Day after notice', date: '2026-11-10' },
      { label: 'Day before notice deadline', date: addDays(S1_NOTICE_END, -1) },
      { label: 'Day after notice deadline', date: addDays(S1_NOTICE_END, 1) },
    ],
    questionId: 'flk2-property-practice-0001',
    milestones: [
      {
        date: S1_EXCHANGE,
        title: 'Contracts exchanged',
        rule: 'SC 6.1.1: the completion date is 20 working days after the date of the contract; time is not of the essence unless a notice to complete is served.',
        kind: 'past',
        sourceIds: ['scs'],
        calc: `Anchor date: ${formatDate(S1_EXCHANGE)}.`,
      },
      {
        date: S1_COMPLETION,
        title: 'Completion due (20 working days)',
        rule: 'SC 6.1.1. “Working day” in SC 1.1.1(m) means Monday to Friday, excluding Christmas Day, Good Friday and statutory bank holidays.',
        kind: 'deadline',
        sourceIds: ['scs', 'bankHolidays'],
        working: { from: S1_EXCHANGE, days: 20 },
        calc: workingNote(S1_EXCHANGE, 20),
        then: 'The notice to complete follows. Until a notice is served, time is not of the essence, so the seller cannot rescind merely because this date has passed.',
      },
      {
        date: S1_NOTICE,
        title: 'Seller serves notice to complete',
        rule: 'SC 6.8.1: after the completion date, a party who is ready, able and willing to complete may give the other a notice to complete.',
        kind: 'action',
        sourceIds: ['scs'],
        calc: `Notice given on ${formatDate(S1_NOTICE)}, after the completion date had passed.`,
      },
      {
        date: S1_NOTICE_END,
        title: 'Last day of the notice: time of the essence',
        rule: 'SC 6.8.2: the parties must complete within 10 working days of giving the notice, excluding the day the notice is given. Time is of the essence.',
        kind: 'deadline',
        sourceIds: ['scs', 'bankHolidays'],
        working: { from: S1_NOTICE, days: 10 },
        calc: workingNote(S1_NOTICE, 10),
        then: 'If the buyer does not complete by this day, SC 7.4.2 lets the seller rescind the contract and forfeit and keep the deposit.',
      },
      {
        date: S1_NOTICE_END,
        title: 'Goal: complete the purchase',
        rule: 'Completing by the last day of the notice avoids rescission. If the buyer does not, SC 7.4.2 lets the seller rescind and forfeit the deposit.',
        kind: 'goal',
        sourceIds: ['scs'],
        calc: `The goal has to be met by the last day of the notice, ${formatDate(S1_NOTICE_END)}.`,
      },
    ],
  },
  {
    id: 'post-completion',
    title: 'After completion: SDLT and registration',
    subject: 'Property practice · FLK2',
    goal: 'The buyer is registered as proprietor of the house.',
    facts:
      'The purchase completed on 15 January 2027. The buyer’s solicitor must file the SDLT return and pay the tax within 14 days, and must apply to HM Land Registry to register the transfer inside the priority period of the official search. The official search was entered on 4 January 2027.',
    defaultToday: '2027-01-20',
    jumps: [
      { label: 'Search day', date: S2_SEARCH },
      { label: 'Completion day', date: S2_COMPLETION },
      { label: 'Day before SDLT deadline', date: addDays(S2_SDLT, -1) },
      { label: 'Day after SDLT deadline', date: addDays(S2_SDLT, 1) },
      { label: 'Day before priority ends', date: addDays(S2_PRIORITY_END, -1) },
    ],
    milestones: [
      {
        date: S2_SEARCH,
        title: 'Official search with priority entered',
        rule: 'LRR 2003 r 147: a purchaser may apply for an official search with priority. The priority period runs for 30 working days (r 131).',
        kind: 'action',
        sourceIds: ['lrr', 'pg12'],
        calc: `Chosen search date: ${formatDate(S2_SEARCH)}. The period starts when the search is entered on the day list.`,
      },
      {
        date: S2_COMPLETION,
        title: 'Completion',
        rule: 'FA 2003 s 76: the SDLT return is due before the end of 14 days after the effective date. For an ordinary sale, the effective date is completion.',
        kind: 'past',
        sourceIds: ['fa2003', 'hmrcSdlt'],
        calc: `Completion date: ${formatDate(S2_COMPLETION)}.`,
      },
      {
        date: S2_SDLT,
        title: 'SDLT return and payment due (14 days)',
        rule: 'FA 2003 s 76(1), read with HMRC SDLTM50100: the 14 days begin on the day after the effective date.',
        kind: 'deadline',
        sourceIds: ['fa2003', 'hmrcSdlt'],
        calc: `Completion on ${formatDate(S2_COMPLETION)}. The 14 days begin on ${formatDate(addDays(S2_COMPLETION, 1))} and end on ${formatDate(S2_SDLT)}.`,
        then: 'A late return and late payment can attract penalties and interest. The registration priority period is separate and runs on to 15 February 2027.',
      },
      {
        date: S2_PRIORITY_END,
        title: 'Priority period ends (30 working days)',
        rule: 'LRR 2003 r 131: the priority period ends at midnight at the end of the 30th working day after the day the search is entered on the day list.',
        kind: 'deadline',
        sourceIds: ['lrr', 'pg12', 'bankHolidays'],
        working: { from: S2_SEARCH, days: 30 },
        calc: workingNote(S2_SEARCH, 30),
        then: 'The transfer application must be entered on the day list before midnight on this day. After that, the buyer loses the protection of the official search.',
      },
      {
        date: S2_PRIORITY_END,
        title: 'Goal: buyer registered as proprietor',
        rule: 'Registration is not complete until HM Land Registry registers the transfer. The application must be lodged within the priority period to keep the buyer’s priority.',
        kind: 'goal',
        sourceIds: ['lrr', 'pg12'],
        calc: `The last day to protect the registration is ${formatDate(S2_PRIORITY_END)}.`,
      },
    ],
  },
  {
    id: 'personal-injury',
    title: 'Personal injury: issuing in time',
    subject: 'Dispute resolution · FLK1',
    goal: 'Issue proceedings before the limitation period expires.',
    facts:
      'The client was injured at work on 1 March 2024. He instructed solicitors in September 2026, and a letter of claim was sent on 15 September 2026. The employer’s insurer is investigating under the Pre-Action Protocol for Personal Injury Claims.',
    defaultToday: '2026-12-10',
    jumps: [
      { label: 'Accident day', date: S3_ACCIDENT },
      { label: 'Letter of claim', date: S3_LETTER },
      { label: 'Day before response', date: addDays(S3_RESPONSE, -1) },
      { label: 'Day before limitation', date: addDays(S3_LIMITATION, -1) },
      { label: 'Limitation day', date: S3_LIMITATION },
    ],
    questionId: 'flk1-dispute-resolution-0001',
    milestones: [
      {
        date: S3_ACCIDENT,
        title: 'Accident: cause of action accrues',
        rule: 'Limitation Act 1980 s 11(1): the three-year period runs from the date the cause of action accrued.',
        kind: 'past',
        sourceIds: ['la1980'],
        calc: `Anchor date: ${formatDate(S3_ACCIDENT)}.`,
      },
      {
        date: S3_LETTER,
        title: 'Letter of claim sent',
        rule: 'Pre-Action Protocol for Personal Injury Claims, paragraph 5.1: the claimant sends a letter of claim with enough information for the defendant to assess liability.',
        kind: 'action',
        sourceIds: ['papPi'],
        calc: `Letter sent on ${formatDate(S3_LETTER)}.`,
      },
      {
        date: S3_ACK,
        title: 'Defendant’s acknowledgment due (21 days)',
        rule: 'Protocol paragraph 6.2: the defendant must reply within 21 calendar days of the date of posting, identifying the insurer.',
        kind: 'deadline',
        sourceIds: ['papPi'],
        calc: `21 calendar days after ${formatDate(S3_LETTER)} gives ${formatDate(S3_ACK)}.`,
        then: 'The insurer’s full response is due three months from acknowledgment.',
      },
      {
        date: S3_RESPONSE,
        title: 'Full protocol response due (3 months)',
        rule: 'Protocol paragraph 6.3: the defendant has a maximum of three months from the date of acknowledgment to investigate and respond.',
        kind: 'deadline',
        sourceIds: ['papPi'],
        calc: `Three months from the acknowledgment on ${formatDate(S3_ACK)} gives ${formatDate(S3_RESPONSE)}, assuming acknowledgment on the last permitted day.`,
        then: 'The limitation period still runs to 1 March 2027. The protocol does not stop time.',
      },
      {
        date: S3_LIMITATION,
        title: 'Limitation expires: three years',
        rule: 'Limitation Act 1980 ss 11(1), 11(4) and 14: three years from accrual or, if later, the date of knowledge. Section 33 allows the court to extend time.',
        kind: 'deadline',
        sourceIds: ['la1980', 'papPi'],
        calc: `Three years from ${formatDate(S3_ACCIDENT)}, excluding the day of the accident (Marren v Dawson Bentley, approved in Pritam Kaur), gives ${formatDate(S3_LIMITATION)}.`,
        then: 'Section 33 gives the court a discretion to extend time, but it is exercised after proceedings are issued. Issue on or before this day.',
      },
      {
        date: S3_LIMITATION,
        title: 'Goal: issue proceedings in time',
        rule: 'The protocol recommends three months for the defendant to respond but does not suspend the limitation period (protocol paragraph 1.6). Issue before the period expires.',
        kind: 'goal',
        sourceIds: ['la1980', 'papPi'],
        calc: `The last day to issue is ${formatDate(S3_LIMITATION)}.`,
      },
    ],
  },
  {
    id: 'inheritance-act',
    title: 'Inheritance Act: the six-month window',
    subject: 'Wills and administration of estates · FLK2',
    goal: 'File the claim within six months of the grant.',
    facts:
      'The deceased died on 12 May 2026. Probate was granted on 12 November 2026. A dependant wants to claim reasonable financial provision under the Inheritance (Provision for Family and Dependants) Act 1975.',
    defaultToday: '2027-04-01',
    jumps: [
      { label: 'Death', date: S4_DEATH },
      { label: 'Grant day', date: S4_GRANT },
      { label: 'Day before deadline', date: addDays(S4_DEADLINE, -1) },
      { label: 'Deadline day', date: S4_DEADLINE },
      { label: 'Day after deadline', date: addDays(S4_DEADLINE, 1) },
    ],
    questionId: 'flk2-wills-and-administration-of-estates-0004',
    milestones: [
      {
        date: S4_DEATH,
        title: 'Death',
        rule: 'The estate opens on death. The claim is brought under the Inheritance (Provision for Family and Dependants) Act 1975.',
        kind: 'past',
        sourceIds: ['ipfda'],
        calc: `Anchor date: ${formatDate(S4_DEATH)}.`,
      },
      {
        date: S4_GRANT,
        title: 'Grant of probate',
        rule: 'IPFDA 1975 s 4: the six-month period runs from the date representation is first taken out, not from the date of death.',
        kind: 'action',
        sourceIds: ['ipfda'],
        calc: `Grant taken out on ${formatDate(S4_GRANT)}.`,
      },
      {
        date: S4_DEADLINE,
        title: 'Six months from the grant: last day to apply',
        rule: 'IPFDA 1975 s 4: an application under s 2 must be made within six months of the first grant unless the court permits a later application.',
        kind: 'deadline',
        sourceIds: ['ipfda'],
        calc: `Six months from ${formatDate(S4_GRANT)} gives ${formatDate(S4_DEADLINE)}.`,
        then: 'After this day an application needs the court’s permission. Section 4 lets the court extend time, but the application is out of time unless permission is granted.',
      },
      {
        date: S4_DEADLINE,
        title: 'Goal: file the claim in time',
        rule: 'Filing by the six-month anniversary keeps the claim inside s 4 and avoids the need to ask the court for permission to apply out of time.',
        kind: 'goal',
        sourceIds: ['ipfda'],
        calc: `The last day to file is ${formatDate(S4_DEADLINE)}.`,
      },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Small presentation helpers.                                        */
/* ------------------------------------------------------------------ */

function statusText(milestone: Milestone, diff: number): string {
  const abs = Math.abs(diff)
  if (milestone.kind === 'deadline') {
    if (diff === 0) return 'due today'
    if (diff > 0) return `${diff} ${daysWord(diff)} left`
    return `${abs} ${daysWord(abs)} ago`
  }
  if (diff === 0) return 'today'
  if (diff > 0) return `in ${diff} ${daysWord(diff)}`
  return `${abs} ${daysWord(abs)} ago`
}

function positionSentence(scenario: Scenario, ordered: Milestone[], today: string): string {
  const onTodayStep = ordered.find((m) => m.date === today && m.kind !== 'goal')
  const onTodayGoal = ordered.find((m) => m.date === today && m.kind === 'goal')
  const before = ordered.filter((m) => daysBetween(today, m.date) < 0)
  const after = ordered.filter((m) => daysBetween(today, m.date) > 0)
  const previous = before[before.length - 1]
  const next = after[0]

  if (onTodayStep) return `Today is the day for “${onTodayStep.title}”.`
  if (onTodayGoal) return `Today is the goal date: ${scenario.goal}`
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

/* ------------------------------------------------------------------ */
/* Component.                                                         */
/* ------------------------------------------------------------------ */

export function TimelineSim() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id)
  const scenario = SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0]
  const [today, setToday] = useState(scenario.defaultToday)

  function pickScenario(id: string) {
    const next = SCENARIOS.find((item) => item.id === id) ?? SCENARIOS[0]
    setScenarioId(next.id)
    setToday(next.defaultToday)
  }

  const todaySafe = /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : scenario.defaultToday

  const ordered = useMemo(
    () =>
      [...scenario.milestones].sort(
        (a, b) => a.date.localeCompare(b.date) || KIND_RANK[a.kind] - KIND_RANK[b.kind],
      ),
    [scenario],
  )

  const stepNodes = ordered.filter((milestone) => milestone.kind !== 'goal')
  const nextStep =
    stepNodes.find((milestone) => daysBetween(todaySafe, milestone.date) >= 0) ??
    ordered.find((milestone) => milestone.kind === 'goal') ??
    ordered[ordered.length - 1]

  const nextIndex = ordered.indexOf(nextStep)
  const following = nextIndex >= 0 ? ordered[nextIndex + 1] : undefined
  const daysLeft = daysBetween(todaySafe, nextStep.date)

  const thenWhat =
    nextStep.kind === 'goal'
      ? `This is the goal: ${scenario.goal}`
      : nextStep.then ??
        (following
          ? following.kind === 'goal'
            ? `The goal: ${scenario.goal}`
            : `${following.title}, on ${formatDate(following.date)}.`
          : 'Nothing further is scheduled in this timeline.')

  const spanStart = ordered[0].date
  const spanEnd = ordered[ordered.length - 1].date
  const totalDays = Math.max(1, daysBetween(spanStart, spanEnd))
  const elapsed = Math.min(totalDays, Math.max(0, daysBetween(spanStart, todaySafe)))
  const progress = Math.round((elapsed / totalDays) * 100)
  const timelineOver = daysBetween(spanEnd, todaySafe) > 0
  const outside =
    daysBetween(spanStart, todaySafe) < 0
      ? 'before'
      : daysBetween(spanEnd, todaySafe) > 0
        ? 'after'
        : null

  const sourceIds = useMemo(() => {
    const ids: SourceId[] = []
    for (const milestone of scenario.milestones) {
      for (const id of milestone.sourceIds) {
        if (!ids.includes(id)) ids.push(id)
      }
      if (milestone.working && !ids.includes('bankHolidays')) ids.push('bankHolidays')
    }
    return ids
  }, [scenario])

  const question = simulatorQuestion(scenario.questionId)

  return (
    <div className="tl-root">
      <section className="sim-card tl-head">
        <p className="tl-eyebrow">Timeline simulator</p>
        <h2>Where are you, and what happens next?</h2>
        <p className="sim-note">
          Pick a scenario, move “today”, and see what has already happened, what is next, how many
          days are left, and what follows. Dates and rules are checked on {CHECKED_LABEL} against
          the sources at the foot of the page. This is independent study material, not SRA
          material.
        </p>
      </section>

      <section className="sim-card tl-picker">
        <h2>Choose a scenario</h2>
        <div className="tl-picker-grid" role="group" aria-label="Choose a scenario">
          {SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === scenario.id ? 'tl-pick active' : 'tl-pick'}
              aria-pressed={item.id === scenario.id}
              onClick={() => pickScenario(item.id)}
            >
              <strong>{item.title}</strong>
              <span>{item.subject}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="sim-grid">
        <section className="sim-card">
          <p className="tl-eyebrow">{scenario.subject}</p>
          <h2>{scenario.title}</h2>
          <h3>The facts</h3>
          <p className="tl-facts">{scenario.facts}</p>
          <h3>The goal</h3>
          <p className="tl-goal">{scenario.goal}</p>
        </section>

        <section className="sim-card">
          <h2>Set today</h2>
          <label className="sim-field" htmlFor="tl-today">
            <span>Today</span>
            <input
              id="tl-today"
              type="date"
              value={todaySafe}
              onChange={(event) => setToday(event.target.value || scenario.defaultToday)}
            />
          </label>
          <div className="sim-actions">
            {scenario.jumps.map((jump) => (
              <button
                key={jump.label}
                type="button"
                className="sim-button"
                onClick={() => setToday(jump.date)}
              >
                {jump.label}
              </button>
            ))}
            <button
              type="button"
              className="sim-button"
              onClick={() => setToday(scenario.defaultToday)}
            >
              Reset
            </button>
          </div>
          <p className="sim-note">
            The starting date sits between two milestones so there is always a next step to show.
            Move it to watch the status chips, the next step and the days-left figure change.
          </p>
        </section>
      </div>

      <section className="sim-card tl-summary" aria-live="polite">
        <h2>Where you are</h2>
        <div className="tl-summary-grid">
          <div className="tl-position">
            <span className="tl-k">Position</span>
            <p>{positionSentence(scenario, ordered, todaySafe)}</p>
          </div>
          <div>
            <span className="tl-k">Next step</span>
            <p>
              <strong>{timelineOver ? 'No further step in this timeline' : nextStep.title}</strong>
            </p>
            <p className="sim-note">
              {timelineOver ? `The last date was ${formatDate(spanEnd)}.` : formatDate(nextStep.date)}
            </p>
          </div>
          <div>
            <span className="tl-k">Days left</span>
            {timelineOver ? (
              <>
                <p className="tl-big">—</p>
                <p className="sim-note">The last date has passed.</p>
              </>
            ) : daysLeft > 0 ? (
              <>
                <p className="tl-big sim-figure">{daysLeft}</p>
                <p className="sim-note">
                  calendar {daysWord(daysLeft)}
                  {nextStep.working
                    ? ` · ${workingDaysBetween(todaySafe, nextStep.date)} working ${daysWord(
                        workingDaysBetween(todaySafe, nextStep.date),
                      )}`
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
          <div className="tl-wide">
            <span className="tl-k">Then what</span>
            <p>{thenWhat}</p>
          </div>
          <div className="tl-goal-cell">
            <span className="tl-k">Goal</span>
            <p>{scenario.goal}</p>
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
            <div className="tl-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="tl-progress-labels">
            <span>{formatShort(spanStart)}</span>
            <span>{progress}% of the way through</span>
            <span>{formatShort(spanEnd)}</span>
          </div>
          {outside && (
            <p className="sim-note tl-outside">
              Today is {outside} the dates in this timeline, so the bar is shown at its nearest
              end.
            </p>
          )}
        </div>
      </section>

      <section className="sim-card tl-timeline-card">
        <h2>The timeline</h2>
        <div className="tl-rail-scroll">
          <ol className="tl-rail" aria-label="Timeline milestones">
            {ordered.map((milestone) => {
              const diff = daysBetween(todaySafe, milestone.date)
              const isPast = diff < 0
              const isToday = diff === 0
              const isNext = milestone === nextStep
              const isGoal = milestone.kind === 'goal'
              const badgeTone = isGoal
                ? 'good'
                : isToday
                  ? 'warn'
                  : milestone.kind === 'deadline' && diff >= 0 && diff <= 14
                    ? 'warn'
                    : ''
              const badgeClass = ['sim-badge', badgeTone].filter(Boolean).join(' ')
              const nodeClass = [
                'tl-node',
                isPast ? 'is-past' : '',
                isToday ? 'is-today' : '',
                isNext ? 'is-next' : '',
                isGoal ? 'is-goal' : '',
              ]
                .filter(Boolean)
                .join(' ')
              const status =
                milestone.kind === 'goal'
                  ? `goal · ${statusText(milestone, diff)}`
                  : statusText(milestone, diff)

              return (
                <li key={`${milestone.date}-${milestone.title}`} className={nodeClass}>
                  <span className="tl-dot" aria-hidden="true" />
                  <div className="tl-node-body">
                    <div className="tl-node-top">
                      <time className="tl-date" dateTime={milestone.date}>
                        {formatShort(milestone.date)}
                      </time>
                      <span className={badgeClass}>{status}</span>
                    </div>
                    <h3 className="tl-node-title">{milestone.title}</h3>
                    <p className="tl-rule">{milestone.rule}</p>
                    {milestone.calc && <p className="tl-calc sim-figure">{milestone.calc}</p>}
                    <p className="sim-cite">
                      Source:{' '}
                      {milestone.sourceIds.map((id, index) => (
                        <span key={id}>
                          {index > 0 ? ' · ' : ''}
                          <a href={SOURCES[id].url} target="_blank" rel="noreferrer">
                            {SOURCES[id].short}
                          </a>
                        </span>
                      ))}{' '}
                      · checked {CHECKED_LABEL}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {scenario.questionId && question && (
        <section className="sim-card tl-question">
          <h2>Practise the linked question</h2>
          <p className="sim-note">
            {question.id} · {question.verified ? 'verified bank question' : 'in review'} · law as at{' '}
            {question.lawAsOf}
          </p>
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
        </section>
      )}

      {scenario.questionId && !question && (
        <p className="sim-note">
          The linked question is not in this build. Run the data build and reload.
        </p>
      )}

      <section className="sim-card tl-sources">
        <h2>Sources and dates</h2>
        <p className="sim-note">
          Every date and rule above is linked to the source it comes from. All sources were checked
          on {CHECKED_LABEL}.
        </p>
        <ul>
          {sourceIds.map((id) => (
            <li key={id}>
              <a href={SOURCES[id].url} target="_blank" rel="noreferrer">
                {SOURCES[id].label}
              </a>
              <span className="sim-cite">
                Checked {CHECKED_LABEL}. {SOURCES[id].note}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

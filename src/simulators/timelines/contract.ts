import type { SubjectLibrary, TimelineSource } from './types'

const LIMITATION_ACT: TimelineSource = {
  label: 'Limitation Act 1980, s 5 (simple contract)',
  short: 'Limitation Act 1980, s 5',
  url: 'https://www.legislation.gov.uk/ukpga/1980/58/section/5',
  checkedOn: '2026-12-07',
  note: 'An action founded on simple contract must be brought within six years from the date the cause of action accrued. The day of accrual is excluded (Marren v Dawson Bentley; Pritam Kaur).',
}

const LIMITATION_CASES: TimelineSource = {
  label:
    'Matthew v Sedman [2021] UKSC 19; Marren v Dawson Bentley & Co Ltd [1961] 2 QB 135; Pritam Kaur v S Russell & Sons Ltd [1973] QB 336',
  short: 'Matthew v Sedman; Marren; Pritam Kaur',
  url: 'https://supremecourt.uk/uploads/uksc_2019_0080_judgment_185fd2a2f4.pdf',
  checkedOn: '2026-12-07',
  note: 'The day on which a cause of action accrues is excluded, so time runs from the next day.',
}

const CONTRACT_TERM: TimelineSource = {
  label: 'The contract (express notice term)',
  short: 'The contract',
  checkedOn: '2026-12-07',
  note: 'The notice period is the period the contract specifies. The date of the notice and the number of days are supplied by the question; there is no public page for the term.',
}

export const contract: SubjectLibrary = {
  subject: 'contract',
  title: 'Contract',
  flk: 'FLK1',
  events: [
    {
      id: 'accrual',
      title: 'Cause of action accrues',
      detail:
        'The breach or other event that completes the cause of action occurs.',
      kind: 'start',
      when: { from: 'accrual' },
      requires: ['accrual'],
      rule: 'Limitation Act 1980 s 5: six years from the date the cause of action accrued for a simple contract.',
      source: LIMITATION_ACT,
      then: 'The limitation period starts on the next day.',
    },
    {
      id: 'limitation-start',
      title: 'Limitation period begins',
      detail:
        'The day of accrual is excluded, so the six-year period runs from this day.',
      kind: 'step',
      when: { from: 'accrual', addDays: 1 },
      requires: ['accrual'],
      rule: 'Marren v Dawson Bentley [1961] 2 QB 135, approved in Pritam Kaur [1973] QB 336: the day of accrual is excluded.',
      source: LIMITATION_CASES,
    },
    {
      id: 'notice-period',
      title: 'Contractual notice period expires',
      detail:
        'The notice period the contract specifies runs from the date the notice is given.',
      kind: 'deadline',
      when: { from: 'noticeDate', addDays: 'noticePeriodDays' },
      requires: ['noticeDate', 'noticePeriodDays'],
      rule: 'The period is the one the contract specifies. The date of the notice and the number of days are supplied by the question.',
      source: CONTRACT_TERM,
    },
    {
      id: 'limitation-expiry',
      title: 'Limitation expires (six years less a day)',
      detail:
        'This is the last day on which a claim can be brought without the court’s permission.',
      kind: 'deadline',
      when: { from: 'limitation-start', addYears: 6, minusDays: 1 },
      requires: ['accrual'],
      rule: 'Limitation Act 1980 s 5: six years from accrual. The day of accrual is excluded, so the last day is the sixth anniversary.',
      source: LIMITATION_ACT,
      then: 'Issue the claim on or before this day.',
    },
    {
      id: 'goal-issue',
      title: 'Goal: issue the claim by this date',
      detail: 'Issue the claim before the limitation period expires.',
      kind: 'goal',
      when: { from: 'limitation-expiry' },
      requires: ['accrual'],
      rule: 'Limitation Act 1980 s 5.',
      source: LIMITATION_ACT,
    },
  ],
}

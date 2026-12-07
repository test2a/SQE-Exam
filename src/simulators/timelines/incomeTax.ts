import type { SubjectLibrary, TimelineSource } from './types'

const TAX_YEAR: TimelineSource = {
  label: 'Income Tax Act 2007, s 4 (the tax year)',
  short: 'Income Tax Act 2007, s 4',
  url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/4',
  checkedOn: '2026-12-07',
  note: 'The tax year 2026/27 begins on 6 April 2026 and ends on 5 April 2027. The section text could not be fetched from legislation.gov.uk; the dates follow the statutory definition and the GOV.UK tax-year guidance.',
}

const HMRC_DEADLINES: TimelineSource = {
  label: 'GOV.UK, Self Assessment tax returns: deadlines',
  short: 'GOV.UK Self Assessment deadlines',
  url: 'https://www.gov.uk/self-assessment-tax-returns/deadlines',
  checkedOn: '2026-12-07',
  note: 'The online return and the balancing payment are due by 11:59pm on 31 January following the tax year. Paper returns are due by 31 October.',
}

const HMRC_PAYMENTS: TimelineSource = {
  label:
    'GOV.UK, Understand your Self Assessment tax bill: payments on account',
  short: 'GOV.UK payments on account',
  url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account',
  checkedOn: '2026-12-07',
  note: 'Payments on account are due by midnight on 31 January and 31 July. Each is usually half of the previous year’s tax bill.',
}

const PENALTIES: TimelineSource = {
  label: 'GOV.UK, Self Assessment tax returns: penalties',
  short: 'GOV.UK Self Assessment penalties',
  url: 'https://www.gov.uk/self-assessment-tax-returns/penalties',
  checkedOn: '2026-12-07',
  note: 'Late filing: £100 initially; after 3 months, £10 a day up to £900; after 6 months, 5% of the tax due or £300, whichever is greater; after 12 months, another 5% or £300. Late payment penalties apply at 30 days, 6 months and 12 months.',
}

export const incomeTax: SubjectLibrary = {
  subject: 'income-tax',
  title: 'Income tax',
  flk: 'FLK1',
  events: [
    {
      id: 'tax-year-start',
      title: 'Tax year begins',
      detail:
        'The tax year starts on 6 April. Income and gains arising from this date belong to the year.',
      kind: 'start',
      when: { from: 'taxYearStart' },
      requires: ['taxYear'],
      rule: 'Income Tax Act 2007 s 4: the tax year runs from 6 April to the following 5 April.',
      source: TAX_YEAR,
    },
    {
      id: 'first-poa',
      title: 'First payment on account due',
      detail:
        'The first payment on account for the year is due by midnight on 31 January within the year.',
      kind: 'deadline',
      when: { from: 'firstPaymentOnAccount' },
      requires: ['taxYear'],
      rule: 'GOV.UK: payments on account are due on 31 January and 31 July. The first payment is half of the previous year’s tax bill.',
      source: HMRC_PAYMENTS,
      then: 'The second payment on account is due on 31 July.',
    },
    {
      id: 'tax-year-end',
      title: 'Tax year ends',
      detail:
        'The income and gains of the year are fixed at 5 April.',
      kind: 'step',
      when: { from: 'taxYearEnd' },
      requires: ['taxYear'],
      rule: 'Income Tax Act 2007 s 4: the tax year ends on 5 April.',
      source: TAX_YEAR,
    },
    {
      id: 'second-poa',
      title: 'Second payment on account due',
      detail:
        'The second payment on account for the year is due by midnight on 31 July.',
      kind: 'deadline',
      when: { from: 'secondPaymentOnAccount' },
      requires: ['taxYear'],
      rule: 'GOV.UK: the second payment on account is due on 31 July.',
      source: HMRC_PAYMENTS,
      then: 'The return and any balancing payment are due on 31 January following the tax year.',
    },
    {
      id: 'filing-deadline',
      title: 'Return and final payment due',
      detail:
        'The online return for the year and any balancing payment are due by 11:59pm on 31 January following the tax year.',
      kind: 'deadline',
      when: { from: 'filingDeadline' },
      requires: ['taxYear'],
      rule: 'GOV.UK: the online return and the balancing payment are due by 31 January following the tax year. An initial £100 penalty applies to a late return.',
      source: HMRC_DEADLINES,
      then: 'Late filing and late payment attract penalties and interest.',
      questionId: 'flk1-business-law-and-practice-0002',
    },
    {
      id: 'penalty-3-months',
      title: 'Three-month penalty step',
      detail:
        'Three months after the filing deadline, daily penalties can apply to a return that is still outstanding.',
      kind: 'step',
      when: { from: 'filing-deadline', addMonths: 3 },
      requires: ['taxYear'],
      rule: 'GOV.UK: after 3 months, additional daily penalties of £10 per day apply, up to a maximum of £900.',
      source: PENALTIES,
    },
    {
      id: 'penalty-6-months',
      title: 'Six-month penalty step',
      detail:
        'Six months after the filing deadline, a further penalty based on the tax due can apply.',
      kind: 'step',
      when: { from: 'filing-deadline', addMonths: 6 },
      requires: ['taxYear'],
      rule: 'GOV.UK: after 6 months, a further penalty of 5% of the tax due or £300, whichever is greater.',
      source: PENALTIES,
    },
    {
      id: 'penalty-12-months',
      title: 'Twelve-month penalty step',
      detail:
        'Twelve months after the filing deadline, another penalty can apply.',
      kind: 'step',
      when: { from: 'filing-deadline', addMonths: 12 },
      requires: ['taxYear'],
      rule: 'GOV.UK: after 12 months, another 5% of the tax due or £300, whichever is greater.',
      source: PENALTIES,
    },
    {
      id: 'goal-file',
      title: 'Goal: return filed and tax paid',
      detail:
        'File the return and pay the balancing payment by the deadline.',
      kind: 'goal',
      when: { from: 'filing-deadline' },
      requires: ['taxYear'],
      rule: 'GOV.UK: file the return and pay the tax by 31 January following the tax year.',
      source: HMRC_DEADLINES,
    },
  ],
}

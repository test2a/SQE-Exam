import { BANK_HOLIDAY_SOURCE } from './bankHolidays'
import type { SubjectLibrary, TimelineSource } from './types'

const SCS: TimelineSource = {
  label:
    'Standard Conditions of Sale (Fifth Edition, 2018 Revision), conditions 1.1.1(m), 6.1.1, 6.8.1, 6.8.2 and 7.4.2',
  short: 'Standard Conditions of Sale (5th ed, 2018)',
  url: 'https://www.lawsociety.org.uk/-/media/files/topics/property/specimen-standard-conditions-of-sale-residential-property-2018.pdf',
  checkedOn: '2026-12-07',
  note: 'The condition text is quoted in the published specimen. The PDF could not be fetched directly, so the text was confirmed against accepted rules scs-6-8-2-ten-working-days-time-of-essence and scs-7-4-2-seller-rescission-forfeits-deposit.',
}

const FA2003: TimelineSource = {
  label: 'Finance Act 2003, s 76 (land transaction return)',
  short: 'Finance Act 2003, s 76',
  url: 'https://www.legislation.gov.uk/ukpga/2003/14/section/76',
  checkedOn: '2026-12-07',
  note: 'The return must be delivered, and the tax paid, before the end of 14 days beginning the day after the effective date. The text is confirmed by HMRC SDLTM50100.',
}

const HMRC_SDLT: TimelineSource = {
  label: 'HMRC, Stamp Duty Land Tax Manual SDLTM50100',
  short: 'HMRC SDLTM50100',
  url: 'https://www.gov.uk/hmrc-internal-manuals/stamp-duty-land-tax-manual/sdltm50100',
  checkedOn: '2026-12-07',
  note: 'From 1 March 2019 a purchaser must make a return and pay the tax before the end of 14 days beginning the day after the effective date.',
}

const LRR: TimelineSource = {
  label: 'Land Registration Rules 2003, r 131 (priority period)',
  short: 'Land Registration Rules 2003, r 131',
  url: 'https://www.legislation.gov.uk/uksi/2003/1417/article/131',
  checkedOn: '2026-12-07',
  note: 'The priority period ends at midnight at the end of the 30th working day after the day the official search application was received. HMLR Practice Guide 12 confirms the count and the noon cut-off.',
}

const PG12: TimelineSource = {
  label: 'HM Land Registry, Practice Guide 12: official searches',
  short: 'HMLR Practice Guide 12',
  url: 'https://www.gov.uk/government/publications/official-searches-and-outline-applications/practice-guide-12-official-searches-and-outline-applications',
  checkedOn: '2026-12-07',
  note: 'Explains the 30-working-day priority period, the noon cut-off on the last day, and the need to enter the protected application on the day list before midnight.',
}

export const propertyPractice: SubjectLibrary = {
  subject: 'property-practice',
  title: 'Property practice',
  flk: 'FLK2',
  events: [
    {
      id: 'instructions',
      title: 'Instructions received',
      detail: 'The seller or buyer instructs the firm and the file is opened.',
      kind: 'start',
      when: { from: 'instructionDate' },
      requires: ['instructionDate'],
      rule: 'The retainer begins the matter. The date is supplied by the question; the contract and the Standard Conditions govern the conveyancing that follows.',
      source: SCS,
    },
    {
      id: 'searches',
      title: 'Searches and official search',
      detail:
        'The buyer’s solicitor makes the searches, including an official search with priority where the title is registered.',
      kind: 'step',
      when: { from: 'searchDate' },
      requires: ['searchDate'],
      rule: 'Land Registration Rules 2003 r 147 permits an official search with priority. The priority period is governed by r 131.',
      source: PG12,
    },
    {
      id: 'exchange',
      title: 'Contracts exchanged',
      detail:
        'The contract becomes binding and the completion date is fixed.',
      kind: 'step',
      when: { from: 'exchangeDate' },
      requires: ['exchangeDate'],
      rule: 'SC 6.1.1: completion is twenty working days after the date of the contract, but time is not of the essence unless a notice to complete is served.',
      source: SCS,
      then: 'Completion is due twenty working days after exchange.',
    },
    {
      id: 'completion-due',
      title: 'Completion due (20 working days)',
      detail:
        'Completion is due twenty working days after exchange. The day of exchange is not counted.',
      kind: 'deadline',
      when: { from: 'exchangeDate', addWorkingDays: 20, excludeStartDay: true },
      requires: ['exchangeDate'],
      rule: 'SC 6.1.1 and SC 1.1.1(m): a working day is Monday to Friday, excluding Christmas Day, Good Friday and statutory bank holidays.',
      source: BANK_HOLIDAY_SOURCE,
      then: 'If the buyer does not complete, the seller may serve a notice to complete.',
    },
    {
      id: 'notice-to-complete',
      title: 'Notice to complete served',
      detail:
        'The seller serves a notice because the buyer has not completed and the seller is ready, able and willing to complete.',
      kind: 'step',
      when: { from: 'noticeServed' },
      requires: ['noticeServed'],
      optional: true,
      rule: 'SC 6.8.1: at any time after the time applicable on the completion date, a party who is ready, able and willing to complete may give the other a notice to complete.',
      source: SCS,
      then: 'The parties must complete within ten working days, excluding the day the notice is given.',
    },
    {
      id: 'notice-expiry',
      title: 'Notice expires: time is of the essence (10 working days)',
      detail: 'The buyer must complete by this day.',
      kind: 'deadline',
      when: {
        from: 'notice-to-complete',
        addWorkingDays: 10,
        excludeStartDay: true,
      },
      requires: ['noticeServed'],
      rule: 'SC 6.8.2: the parties must complete within ten working days of giving the notice, excluding the day on which it is given. Time is of the essence.',
      source: BANK_HOLIDAY_SOURCE,
      then: 'If the buyer does not complete, SC 7.4.2 lets the seller rescind and keep the deposit.',
    },
    {
      id: 'rescission',
      title: 'Seller may rescind and forfeit the deposit',
      detail:
        'If the buyer still has not completed, the seller may rescind the contract and keep the deposit.',
      kind: 'step',
      when: { from: 'notice-expiry', addDays: 1 },
      requires: ['noticeServed'],
      optional: true,
      rule: 'SC 7.4.2: if the buyer does not comply with a notice to complete, the seller may rescind the contract and may forfeit and keep the deposit.',
      source: SCS,
    },
    {
      id: 'completion-actual',
      title: 'Completion',
      detail: 'The purchase completes and the buyer pays the balance.',
      kind: 'step',
      when: { from: 'completionDate' },
      requires: ['completionDate'],
      rule: 'Completion is the effective date of the transaction for SDLT and the date from which the post-completion steps run.',
      source: FA2003,
      then: 'The SDLT return and payment are due within 14 days.',
    },
    {
      id: 'sdlt-return',
      title: 'SDLT return and payment due (14 days)',
      detail:
        'The buyer’s solicitor must deliver the land transaction return and pay the tax.',
      kind: 'deadline',
      when: { from: 'completion-actual', addDays: 14 },
      requires: ['completionDate'],
      rule: 'FA 2003 s 76: the return and payment are due before the end of 14 days beginning the day after the effective date. HMRC SDLTM50100 confirms the count.',
      source: FA2003,
      then: 'A late return and late payment can attract penalties and interest. The registration priority period is separate.',
      questionId: 'flk2-property-practice-0004',
    },
    {
      id: 'goal-sdlt',
      title: 'Goal: SDLT return filed and tax paid',
      detail: 'File the return and pay the tax by this date.',
      kind: 'goal',
      when: { from: 'sdlt-return' },
      requires: ['completionDate'],
      rule: 'FA 2003 s 76.',
      source: HMRC_SDLT,
    },
    {
      id: 'lr-application',
      title: 'Priority period ends: Land Registry application must be lodged',
      detail:
        'The application to register the transfer must be entered on the day list before midnight on this day. Deliver it by noon to be safe.',
      kind: 'deadline',
      when: {
        from: 'searchDate',
        addWorkingDays: 30,
        excludeStartDay: true,
      },
      requires: ['searchDate', 'completionDate'],
      rule: 'LRR 2003 r 131: the priority period ends at midnight at the end of the 30th working day after the day the search application was received. HMLR Practice Guide 12 says to deliver the application by noon on the last day.',
      source: LRR,
      then: 'If the application is not lodged in time, the buyer loses the protection of the official search.',
    },
    {
      id: 'registration',
      title: 'Goal: buyer registered as proprietor',
      detail:
        'Registration is not complete until HM Land Registry registers the transfer.',
      kind: 'goal',
      when: { from: 'lr-application' },
      requires: ['searchDate', 'completionDate'],
      rule: 'The application must be entered on the day list before the priority period ends. Registration then completes the transfer.',
      source: PG12,
    },
    {
      id: 'goal-complete',
      title: 'Goal: complete the purchase',
      detail: 'Complete on the completion date.',
      kind: 'goal',
      when: { from: 'completion-due' },
      requires: ['exchangeDate'],
      rule: 'SC 6.1.1: completion is due twenty working days after the date of the contract.',
      source: SCS,
    },
    {
      id: 'goal-notice',
      title: 'Goal: complete by the notice deadline',
      detail:
        'Complete by the last day of the notice to avoid rescission.',
      kind: 'goal',
      when: { from: 'notice-expiry' },
      requires: ['noticeServed'],
      rule: 'SC 6.8.2 and SC 7.4.2.',
      source: SCS,
    },
  ],
}

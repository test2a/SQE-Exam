import { contract } from './contract'
import { disputeResolution } from './disputeResolution'
import { incomeTax } from './incomeTax'
import { propertyPractice } from './propertyPractice'
import { solicitorsAccounts } from './solicitorsAccounts'
import { willsAndEstates } from './willsAndEstates'
import type {
  Inputs,
  QuestionBinding,
  SubjectId,
  SubjectLibrary,
} from './types'

/** Every subject library, keyed by subject. */
export const LIBRARIES: Record<SubjectId, SubjectLibrary> = {
  contract,
  'dispute-resolution': disputeResolution,
  'income-tax': incomeTax,
  'property-practice': propertyPractice,
  'solicitors-accounts': solicitorsAccounts,
  'wills-and-estates': willsAndEstates,
}

export const SUBJECT_LABELS: Record<SubjectId, string> = {
  contract: 'Contract',
  'dispute-resolution': 'Dispute resolution',
  'income-tax': 'Income tax',
  'property-practice': 'Property practice',
  'solicitors-accounts': 'Solicitors accounts',
  'wills-and-estates': 'Wills and administration of estates',
}

/** Display order inside each FLK group. */
export const SUBJECT_ORDER: SubjectId[] = [
  'contract',
  'dispute-resolution',
  'income-tax',
  'property-practice',
  'solicitors-accounts',
  'wills-and-estates',
]

/**
 * Layer 2. A question contributes only the dates and day-counts its facts
 * reach. Everything else comes from the subject library.
 */
export const BINDINGS: QuestionBinding[] = [
  {
    questionId: 'flk2-property-practice-0001',
    subject: 'property-practice',
    inputs: { exchangeDate: '2026-10-05', noticeServed: '2026-11-09' },
    optionalEvents: ['notice-to-complete', 'rescission'],
  },
  {
    questionId: 'flk2-property-practice-0003',
    subject: 'property-practice',
    inputs: { exchangeDate: '2026-10-05', noticeServed: '2026-11-09' },
    optionalEvents: ['notice-to-complete', 'rescission'],
  },
  {
    questionId: 'flk2-property-practice-0004',
    subject: 'property-practice',
    inputs: { completionDate: '2027-01-15' },
  },
  {
    questionId: 'flk1-dispute-resolution-0001',
    subject: 'dispute-resolution',
    inputs: { accrual: '2024-03-01' },
  },
  {
    questionId: 'flk1-dispute-resolution-0003',
    subject: 'dispute-resolution',
    inputs: { accrual: '2024-03-01' },
    note: 'The bank question states that the last day is 28 February 2027. The library computes 1 March 2027 because the day of the accident is excluded and the period starts on 2 March 2024 (Marren v Dawson Bentley; Pritam Kaur). Check the question before relying on its date.',
  },
  {
    questionId: 'flk2-wills-and-administration-of-estates-0004',
    subject: 'wills-and-estates',
    inputs: { deathDate: '2026-05-12', grantDate: '2026-11-12' },
  },
  {
    questionId: 'flk2-solicitors-accounts-0008',
    subject: 'solicitors-accounts',
    inputs: { received: '2026-03-03', daysHeld: 90 },
  },
  {
    questionId: 'flk1-business-law-and-practice-0002',
    subject: 'income-tax',
    inputs: { taxYear: '2026/27' },
  },
]

/**
 * Expand a tax-year label into the dates the income tax library names. This is
 * the only normalisation a binding needs; a new tax-year question supplies the
 * label and every event follows.
 */
export function normaliseInputs(binding: QuestionBinding): Inputs {
  const inputs: Inputs = { ...binding.inputs }

  if (binding.subject === 'income-tax' && typeof inputs.taxYear === 'string') {
    const match = /^(\d{4})\/(\d{2})$/.exec(inputs.taxYear)
    if (match) {
      const startYear = Number(match[1])
      const endYear = startYear + 1
      inputs.taxYearStart = `${startYear}-04-06`
      inputs.taxYearEnd = `${endYear}-04-05`
      inputs.firstPaymentOnAccount = `${endYear}-01-31`
      inputs.secondPaymentOnAccount = `${endYear}-07-31`
      inputs.filingDeadline = `${endYear + 1}-01-31`
    }
  }

  return inputs
}

import type { SubjectLibrary, TimelineSource } from './types'

const SRA_ACCOUNTS: TimelineSource = {
  label:
    'SRA Accounts Rules 2019, rules 2.3, 2.5, 6.1, 7.1, 7.2, 8.3 and 13.1',
  short: 'SRA Accounts Rules 2019',
  url: 'https://www.sra.org.uk/solicitors/standards-regulations/accounts-rules/',
  checkedOn: '2026-12-07',
  note: 'Rule 7.1 requires a fair sum of interest; r 7.2 permits a written arrangement with informed consent; r 8.3 requires reconciliation at least every five weeks; r 13.1 requires accounting records to be kept for at least six years.',
}

export const solicitorsAccounts: SubjectLibrary = {
  subject: 'solicitors-accounts',
  title: 'Solicitors accounts',
  flk: 'FLK2',
  events: [
    {
      id: 'receipt',
      title: 'Client money received',
      detail:
        'The firm receives the sale proceeds and pays them into the client account.',
      kind: 'start',
      when: { from: 'received' },
      requires: ['received'],
      rule: 'SRA Accounts Rules 2019 r 2.3: client money must be paid promptly into a client account.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'written-policy',
      title: 'Written interest policy applies',
      detail:
        'The firm’s written policy, given to the client at the outset, sets the rate and the 30-day threshold for interest on client money.',
      kind: 'step',
      when: { from: 'received' },
      requires: ['received'],
      rule: 'r 7.2: a firm may agree a different interest arrangement in writing if it gives the client enough information to give informed consent.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'interest-threshold',
      title: '30-day interest threshold reached',
      detail:
        'The money has been held for 30 days. The policy pays interest on money held for more than 30 days, so the holding qualifies from the next day.',
      kind: 'step',
      when: { from: 'received', addDays: 30 },
      requires: ['received'],
      rule: 'r 7.1: account to the client for a fair sum of interest on client money. The firm’s written policy is the r 7.2 arrangement.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'reconciliation',
      title: 'Client account reconciliation due (at least every five weeks)',
      detail:
        'If the last reconciliation was on the receipt date, the next is due by this day. The COFA or a manager must sign off the reconciliation.',
      kind: 'deadline',
      when: { from: 'received', addDays: 35 },
      requires: ['received'],
      rule: 'r 8.3: complete a reconciliation of the bank statement balance with the cash book balance and the client ledger total at least every five weeks. The period is calendar days, not working days.',
      source: SRA_ACCOUNTS,
      then: 'Investigate and resolve any difference promptly.',
    },
    {
      id: 'breach-discovered',
      title: 'Breach discovered',
      detail: 'A breach of the accounts rules is discovered.',
      kind: 'step',
      when: { from: 'breachDiscovered' },
      requires: ['breachDiscovered'],
      rule: 'r 6.1: correct any breach promptly upon discovery.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'breach-corrected',
      title: 'Breach corrected',
      detail:
        'The breach is corrected and any money improperly withheld or withdrawn is replaced.',
      kind: 'step',
      when: { from: 'breachCorrected' },
      requires: ['breachCorrected'],
      rule: 'r 6.1: any money improperly withheld or withdrawn from a client account must be immediately paid into the account or replaced as appropriate.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'distribution',
      title: 'Client money returned and interest paid (90 days)',
      detail:
        'The estate is distributed after 90 days. The interest for the period is calculated on the amount held at the policy rate.',
      kind: 'step',
      when: { from: 'received', addDays: 'daysHeld' },
      requires: ['received', 'daysHeld'],
      rule: 'r 2.5: return client money promptly when there is no longer any proper reason to hold it. r 7.1: account for a fair sum of interest.',
      source: SRA_ACCOUNTS,
      then: 'The interest calculation is shown in the linked question.',
      questionId: 'flk2-solicitors-accounts-0008',
    },
    {
      id: 'goal-pay',
      title: 'Goal: interest paid and estate distributed',
      detail:
        'Pay the estate the interest due under the policy and return the client money.',
      kind: 'goal',
      when: { from: 'distribution' },
      requires: ['received', 'daysHeld'],
      rule: 'rr 2.5 and 7.1.',
      source: SRA_ACCOUNTS,
    },
    {
      id: 'retention',
      title: 'Accounting records may not be destroyed (six years)',
      detail:
        'The receipt record must be kept for at least six years. The firm may keep it longer.',
      kind: 'deadline',
      when: { from: 'received', addYears: 6 },
      requires: ['received'],
      rule: 'r 13.1: store all accounting records securely and retain them for at least six years.',
      source: SRA_ACCOUNTS,
    },
  ],
}

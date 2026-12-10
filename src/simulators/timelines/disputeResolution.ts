import type { SubjectLibrary, TimelineSource } from './types'

/* Sources. Each event names the source that supports its date or rule. */

const LIMITATION_ACT: TimelineSource = {
  label: 'Limitation Act 1980, s 11(4)',
  short: 'Limitation Act 1980, s 11',
  url: 'https://www.legislation.gov.uk/ukpga/1980/58/section/11',
  checkedOn: '2026-12-07',
  note: 'Three years from accrual or, if later, the date of knowledge. Section 33 gives the court a discretion to extend. The accepted rule limitation-personal-injury-three-years cites s 11.',
}

const LIMITATION_CASES: TimelineSource = {
  label:
    'Matthew v Sedman [2021] UKSC 19; Marren v Dawson Bentley & Co Ltd [1961] 2 QB 135; Pritam Kaur v S Russell & Sons Ltd [1973] QB 336',
  short: 'Matthew v Sedman; Marren; Pritam Kaur',
  url: 'https://supremecourt.uk/uploads/uksc_2019_0080_judgment_185fd2a2f4.pdf',
  checkedOn: '2026-12-07',
  note: 'The day on which a cause of action accrues is excluded, so time runs from the next day. If the last day falls on a day the court office is closed, Pritam Kaur extends the time to the next open day.',
}

const PAP_PI: TimelineSource = {
  label: 'Pre-Action Protocol for Personal Injury Claims, paras 1.6, 5.1, 6.2 and 6.3',
  short: 'Pre-Action Protocol for Personal Injury Claims',
  url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/protocol/prot_pic',
  checkedOn: '2026-12-07',
  note: 'Paragraph 1.6 recommends three months but does not stop time; paragraph 6.2 gives 21 calendar days to acknowledge; paragraph 6.3 gives three months from acknowledgment to respond.',
}

const CPR_7: TimelineSource = {
  label: 'Civil Procedure Rules, Part 7 (rr 7.2 and 7.5)',
  short: 'CPR Part 7',
  url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/rules/part07',
  checkedOn: '2026-12-07',
  note: 'Proceedings are started when the court issues the claim form (r 7.2). The claim form must be served before midnight four months after issue (r 7.5).',
}

const CPR_15: TimelineSource = {
  label: 'Civil Procedure Rules, Part 15 (r 15.4)',
  short: 'CPR Part 15',
  url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/rules/part15',
  checkedOn: '2026-12-07',
  note: 'The defence is due 14 days after service of the particulars of claim, or 28 days if the defendant files an acknowledgment of service.',
}

const CPR_36: TimelineSource = {
  label: 'Civil Procedure Rules, Part 36 (rr 36.5, 36.13 and 36.17)',
  short: 'CPR Part 36',
  url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/rules/part36',
  checkedOn: '2026-12-07',
  note: 'A Part 36 offer must be open for acceptance for at least 21 days. Acceptance within that period carries the costs consequences in r 36.13; r 36.17 applies after judgment.',
}

const CPR_COURT: TimelineSource = {
  label: 'Civil Procedure Rules, Parts 26-44',
  short: 'CPR Parts 26-44',
  url: 'https://www.justice.gov.uk/courts/procedure-rules/civil/rules',
  checkedOn: '2026-12-07',
  note: 'The dates for allocation, directions, disclosure, witness statements, experts, trial, judgment and costs are set by the court or supplied by the question; the relevant Part is named in each event rule.',
}

/* The library. Every event is ordered, but the renderer sorts by date. */

export const disputeResolution: SubjectLibrary = {
  subject: 'dispute-resolution',
  title: 'Dispute resolution',
  flk: 'FLK1',
  events: [
    {
      id: 'accrual',
      title: 'Cause of action accrues',
      detail:
        'The injury and the employer’s breach occur on the same day. Time starts to run from the next day, not from this day.',
      kind: 'start',
      when: { from: 'accrual' },
      requires: ['accrual'],
      rule: 'Limitation Act 1980 s 11(1) applies to an action for damages for personal injury. The day of accrual is excluded from the computation (Marren v Dawson Bentley; Pritam Kaur).',
      source: LIMITATION_ACT,
      then: 'The limitation period starts on the next day.',
    },
    {
      id: 'limitation-start',
      title: 'Limitation period begins',
      detail:
        'The day of the accident is not counted, so the three-year period runs from this day.',
      kind: 'step',
      when: { from: 'accrual', addDays: 1 },
      requires: ['accrual'],
      rule: 'Marren v Dawson Bentley [1961] 2 QB 135, approved in Pritam Kaur [1973] QB 336: the day of the accident is excluded.',
      source: LIMITATION_CASES,
    },
    {
      id: 'protocol-letter',
      title: 'Letter of claim sent',
      detail:
        'The claimant sends a letter of claim with enough information for the defendant to assess liability.',
      kind: 'step',
      when: { from: 'letterOfClaimDate' },
      requires: ['letterOfClaimDate'],
      rule: 'Pre-Action Protocol for Personal Injury Claims, para 5.1.',
      source: PAP_PI,
    },
    {
      id: 'protocol-ack',
      title: 'Defendant’s acknowledgment due (21 days)',
      detail:
        'The defendant must identify its insurer and respond to the letter within 21 calendar days.',
      kind: 'deadline',
      when: { from: 'letterOfClaimDate', addDays: 21 },
      requires: ['letterOfClaimDate'],
      rule: 'Protocol para 6.2: 21 calendar days from the date of posting.',
      source: PAP_PI,
      then: 'The full protocol response is due three months from acknowledgment.',
    },
    {
      id: 'protocol-response',
      title: 'Full protocol response due (3 months)',
      detail:
        'The defendant has a maximum of three months from acknowledgment to investigate and respond.',
      kind: 'deadline',
      when: { from: 'protocol-ack', addMonths: 3 },
      requires: ['letterOfClaimDate'],
      rule: 'Protocol para 6.3: three months from the date of acknowledgment. The count assumes acknowledgment on the last permitted day.',
      source: PAP_PI,
      then: 'The protocol does not stop time. The limitation period continues to run.',
    },
    {
      id: 'limitation-expiry',
      title: 'Limitation expires (three years from accrual)',
      detail:
        'This is the last day on which proceedings can be issued without the court’s permission.',
      kind: 'deadline',
      when: { from: 'limitation-start', addYears: 3, minusDays: 2 },
      requires: ['accrual'],
      rule: 'Limitation Act 1980 s 11(4): three years from accrual or, if later, the date of knowledge. Section 33 allows the court to extend time after proceedings are issued. Issue well before this date: the bank contains two verified questions that disagree by one day on how the last day is counted, and that disagreement is under dispute.',
      source: LIMITATION_ACT,
      then: 'Issue on or before this day. Section 33 is not a substitute for issuing in time.',
      questionId: 'flk1-dispute-resolution-0001',
    },
    {
      id: 'goal-issue',
      title: 'Goal: issue proceedings by this date',
      detail: 'Issue the claim form on or before the limitation date.',
      kind: 'goal',
      when: { from: 'limitation-expiry' },
      requires: ['accrual'],
      rule: 'The protocol does not suspend the limitation period (protocol para 1.6). Issue by the last day.',
      source: LIMITATION_ACT,
    },
    {
      id: 'issue',
      title: 'Claim form issued',
      detail: 'Proceedings are started when the court issues the claim form.',
      kind: 'step',
      when: { from: 'issueDate' },
      requires: ['issueDate'],
      rule: 'CPR r 7.2: proceedings are started when the court issues a claim form.',
      source: CPR_7,
      then: 'Serve the claim form within four months.',
    },
    {
      id: 'service-deadline',
      title: 'Claim form must be served (4 months)',
      detail:
        'The claim form must be served before midnight four months after issue.',
      kind: 'deadline',
      when: { from: 'issueDate', addMonths: 4 },
      requires: ['issueDate'],
      rule: 'CPR r 7.5(1): service must be completed before midnight on the calendar day four months after the date of issue.',
      source: CPR_7,
      then: 'The defence is due 14 days after service of the particulars of claim.',
    },
    {
      id: 'service',
      title: 'Claim form served',
      detail: 'The claim form and particulars are served on the defendant.',
      kind: 'step',
      when: { from: 'serviceDate' },
      requires: ['serviceDate'],
      rule: 'CPR Part 6 and r 7.5 govern service.',
      source: CPR_7,
    },
    {
      id: 'defence',
      title: 'Defence due (14 days)',
      detail:
        'The defendant must file a defence within 14 days after service of the particulars of claim, or 28 days if it files an acknowledgment of service.',
      kind: 'deadline',
      when: { from: 'serviceDate', addDays: 14 },
      requires: ['serviceDate'],
      rule: 'CPR r 15.4(1): 14 days after service of the particulars of claim, or 28 days if an acknowledgment of service is filed.',
      source: CPR_15,
      then: 'The court allocates the claim to a track.',
    },
    {
      id: 'allocation',
      title: 'Allocation',
      detail:
        'The court allocates the claim to the small claims, fast, intermediate or multi-track.',
      kind: 'step',
      when: { from: 'allocationDate' },
      requires: ['allocationDate'],
      rule: 'CPR Part 26 governs allocation and case management.',
      source: CPR_COURT,
    },
    {
      id: 'directions',
      title: 'Case management directions',
      detail:
        'The court sets the timetable for disclosure, witness statements, experts and trial.',
      kind: 'step',
      when: { from: 'directionsDate' },
      requires: ['directionsDate'],
      rule: 'CPR Parts 27-29 govern case management directions.',
      source: CPR_COURT,
    },
    {
      id: 'disclosure',
      title: 'Disclosure',
      detail:
        'The parties disclose the documents on which they rely and the documents that adversely affect their case.',
      kind: 'step',
      when: { from: 'disclosureDate' },
      requires: ['disclosureDate'],
      rule: 'CPR Part 31 governs disclosure.',
      source: CPR_COURT,
    },
    {
      id: 'witness-statements',
      title: 'Exchange of witness statements',
      detail:
        'The parties exchange the statements of the witnesses they intend to call.',
      kind: 'step',
      when: { from: 'witnessStatementsDate' },
      requires: ['witnessStatementsDate'],
      rule: 'CPR Part 32 governs witness evidence.',
      source: CPR_COURT,
    },
    {
      id: 'expert-evidence',
      title: 'Expert evidence',
      detail:
        'The parties exchange expert reports in the areas the court has permitted.',
      kind: 'step',
      when: { from: 'expertEvidenceDate' },
      requires: ['expertEvidenceDate'],
      rule: 'CPR Part 35 governs expert evidence.',
      source: CPR_COURT,
    },
    {
      id: 'trial',
      title: 'Trial',
      detail: 'The claim is heard at trial.',
      kind: 'step',
      when: { from: 'trialDate' },
      requires: ['trialDate'],
      rule: 'CPR Parts 27-29 govern the trial and the trial timetable.',
      source: CPR_COURT,
    },
    {
      id: 'judgment',
      title: 'Judgment',
      detail: 'The court gives judgment and makes any orders that follow.',
      kind: 'step',
      when: { from: 'judgmentDate' },
      requires: ['judgmentDate'],
      rule: 'CPR Part 40 governs judgment and orders.',
      source: CPR_COURT,
    },
    {
      id: 'costs',
      title: 'Costs order',
      detail: 'The court decides who pays the costs and on what basis.',
      kind: 'step',
      when: { from: 'costsDate' },
      requires: ['costsDate'],
      rule: 'CPR r 44.2: the general rule is that the unsuccessful party pays the successful party’s costs, but the court has a discretion.',
      source: CPR_COURT,
    },
    {
      id: 'part36-offer',
      title: 'Part 36 offer made',
      detail:
        'A party makes a written offer to settle under Part 36. It must be open for acceptance for at least 21 days.',
      kind: 'step',
      when: { from: 'part36OfferDate' },
      requires: ['part36OfferDate'],
      optional: true,
      rule: 'CPR r 36.5(1)(c): the offer must specify a period of not less than 21 days within which the defendant will be liable for the claimant’s costs if the offer is accepted.',
      source: CPR_36,
      then: 'If the offer is accepted within 21 days, the claimant is entitled to costs under r 36.13.',
    },
    {
      id: 'part36-period-end',
      title: 'Part 36 relevant period ends (21 days)',
      detail:
        'After this date the offer may still be accepted, but the costs consequences change.',
      kind: 'deadline',
      when: { from: 'part36-offer', addDays: 21 },
      requires: ['part36OfferDate'],
      optional: true,
      rule: 'CPR rr 36.5(1)(c), 36.13 and 36.17. If the offer is not beaten at trial, the court may order indemnity costs and an additional amount.',
      source: CPR_36,
      then: 'The court applies the costs consequences in r 36.17 after judgment.',
    },
  ],
}

import type { SubjectLibrary, TimelineSource } from './types'

const IPFDA: TimelineSource = {
  label:
    'Inheritance (Provision for Family and Dependants) Act 1975, s 4 (time limit)',
  short: 'Inheritance Act 1975, s 4',
  url: 'https://www.legislation.gov.uk/ukpga/1975/63/section/4',
  checkedOn: '2026-12-07',
  note: 'An application under s 2 must be made within six months from the date representation is first taken out, unless the court permits a later application. The section text was returned by the legislation.gov.uk search result; direct fetch was blocked.',
}

const IHT: TimelineSource = {
  label:
    'Inheritance Tax Act 1984, s 227; GOV.UK, Pay your Inheritance Tax bill: in yearly instalments',
  short: 'IHTA 1984, s 227',
  url: 'https://www.gov.uk/paying-inheritance-tax/yearly-instalments',
  checkedOn: '2026-12-07',
  note: 'The first instalment is due at the end of the sixth month after the death. Qualifying tax may be paid in ten equal yearly instalments; the election is made on form IHT400.',
}

const IPFDA_DISTRIBUTION: TimelineSource = {
  label:
    'Inheritance (Provision for Family and Dependants) Act 1975, s 20 (protection of personal representatives)',
  short: 'Inheritance Act 1975, s 20',
  url: 'https://www.legislation.gov.uk/ukpga/1975/63/section/20',
  checkedOn: '2026-12-07',
  note: 'Personal representatives are not liable for distributing estate assets after the six-month period from the grant. The distribution date itself is supplied by the question.',
}

export const willsAndEstates: SubjectLibrary = {
  subject: 'wills-and-estates',
  title: 'Wills and administration of estates',
  flk: 'FLK2',
  events: [
    {
      id: 'death',
      title: 'Death',
      detail: 'The estate opens on death.',
      kind: 'start',
      when: { from: 'deathDate' },
      requires: ['deathDate'],
      rule: 'The estate opens on death. A claim under the Inheritance Act is brought against the estate.',
      source: IPFDA,
    },
    {
      id: 'grant',
      title: 'Grant of probate',
      detail: 'Representation is first taken out.',
      kind: 'step',
      when: { from: 'grantDate' },
      requires: ['grantDate'],
      rule: 'IPFDA 1975 s 4: the six-month period runs from the date representation is first taken out, not from the date of death.',
      source: IPFDA,
      then: 'The six-month Inheritance Act window runs from this date.',
    },
    {
      id: 'ipfda-window-ends',
      title: 'Six months from the grant: last day to apply',
      detail:
        'An application under s 2 must be made by this day unless the court permits a later application.',
      kind: 'deadline',
      when: { from: 'grantDate', addMonths: 6 },
      requires: ['grantDate'],
      rule: 'IPFDA 1975 s 4: six months from the first grant. The court has a discretion to permit a later application.',
      source: IPFDA,
      then: 'After this day an application needs the court’s permission. Section 4 allows the court to extend time, but permission is not automatic.',
      questionId: 'flk2-wills-and-administration-of-estates-0004',
    },
    {
      id: 'goal-claim',
      title: 'Goal: file the Inheritance Act claim in time',
      detail:
        'File the claim by the six-month anniversary of the grant.',
      kind: 'goal',
      when: { from: 'ipfda-window-ends' },
      requires: ['grantDate'],
      rule: 'Filing by the six-month anniversary keeps the claim inside s 4 and avoids the need to ask the court for permission to apply out of time.',
      source: IPFDA,
    },
    {
      id: 'iht-due',
      title: 'Inheritance Tax due',
      detail:
        'The first instalment of Inheritance Tax is due at the end of the sixth month after the death.',
      kind: 'deadline',
      when: { from: 'ihtDueDate' },
      requires: ['ihtDueDate'],
      rule: 'IHTA 1984 s 227(3): the first instalment is due six months after the end of the month in which the death occurred.',
      source: IHT,
      then: 'The personal representatives may elect to pay the tax on qualifying property by ten equal yearly instalments.',
    },
    {
      id: 'iht-instalment-option',
      title: 'IHT instalment option',
      detail:
        'The personal representatives may elect on form IHT400 to pay the tax on qualifying property by ten equal yearly instalments.',
      kind: 'step',
      when: { from: 'ihtDueDate' },
      requires: ['ihtDueDate'],
      rule: 'IHTA 1984 s 227: ten equal yearly instalments. Interest normally runs on the unpaid tax. The right to pay by instalments ends if the qualifying property is sold.',
      source: IHT,
    },
    {
      id: 'distribution',
      title: 'Distribution of the estate',
      detail: 'The personal representatives distribute the estate.',
      kind: 'step',
      when: { from: 'distributionDate' },
      requires: ['distributionDate'],
      rule: 'IPFDA 1975 s 20: personal representatives are not liable for distributing after the six-month period from the grant.',
      source: IPFDA_DISTRIBUTION,
    },
  ],
}

# Study tools queue (paused)

Status: 268 tools across 67/161 topics; 67/161 topics have all four types. Last updated: 2026-12-22.

## Completed subject parts

- `data/study-tools/flk1-business-law-and-practice-a.json` — 7 topics, 28 tools
- `data/study-tools/flk1-business-law-and-practice-b.json` — 6 topics, 24 tools
- `data/study-tools/flk1-contract-a.json` — 8 topics, 32 tools
- `data/study-tools/flk1-contract-b.json` — 7 topics, 28 tools
- `data/study-tools/flk1-dispute-resolution-b.json` — 7 topics, 28 tools
- `data/study-tools/flk1-legal-services-a.json` — 7 topics, 28 tools
- `data/study-tools/flk1-tort-a.json` — 6 topics, 24 tools
- `data/study-tools/flk1-tort-b.json` — 5 topics, 20 tools
- `data/study-tools/flk2-criminal-a.json` — 6 topics, 24 tools
- `data/study-tools/flk2-property-a.json` — 8 topics, 32 tools

## Remaining topics (94)

### FLK1 dispute-resolution (7 topics remaining)

- pre-action-protocols-and-limitation
- commencing-proceedings
- service-and-jurisdiction
- defending-and-default-judgment
- case-management-and-tracks
- disclosure-and-evidence
- interim-applications

### FLK1 legal-system (9 topics remaining)

- sources-of-law
- precedent-and-courts
- civil-justice-system
- criminal-justice-system
- judiciary-and-legal-profession
- juries-magistrates-and-tribunals
- funding-legal-services
- human-rights
- access-to-justice

### FLK1 constitutional-and-administrative-law-and-eu-law (10 topics remaining)

- constitution-and-sovereignty
- rule-of-law-and-separation-of-powers
- parliament-and-legislation
- devolution
- prerogative-and-conventions
- human-rights-act-and-echr
- judicial-review-grounds
- judicial-review-procedure-and-remedies
- retained-eu-law
- eu-law-principles

### FLK1 legal-services (6 topics remaining)

- money-laundering-and-sanctions
- financial-services
- undertakings-and-third-parties
- equality-diversity-and-discrimination
- regulation-and-ombudsman
- professional-indemnity

### FLK2 property-practice (7 topics remaining)

- leasehold-transactions
- commercial-leases
- lease-covenants-and-breach
- security-of-tenure-lta-1954
- stamp-duty-land-tax
- mortgages-and-lenders
- property-ethics-and-aml

### FLK2 wills-and-administration-of-estates (11 topics remaining)

- will-validity-and-formalities
- testamentary-capacity-and-undue-influence
- revocation-and-alteration
- intestacy
- probate-and-letters-of-administration
- administration-of-estates
- inheritance-tax-lifetime-and-death
- inheritance-tax-reliefs
- post-death-variations
- claims-under-1975-act
- estate-accounts-and-distribution

### FLK2 solicitors-accounts (9 topics remaining)

- client-and-business-accounts
- client-money-and-third-party-money
- receipts-and-payments
- transfers-and-withdrawals
- interest
- ledgers-and-bookkeeping
- billing-vat-and-disbursements
- breaches-and-remedies
- accountant-reports-and-compliance

### FLK2 land-law (12 topics remaining)

- estates-and-interests
- registered-land-priority-and-protection
- unregistered-land-and-land-charges
- co-ownership-and-severance
- trusts-of-land-tolata
- easements-and-profits
- freehold-covenants
- leases-and-leasehold-covenants
- mortgages
- adverse-possession
- proprietary-estoppel
- registration-formalities-and-overriding-interests

### FLK2 trusts (12 topics remaining)

- creation-and-three-certainties
- constitution-and-formalities
- resulting-trusts
- constructive-trusts
- charitable-trusts
- trustees-appointment-and-removal
- trustee-duties-and-powers
- investment-and-delegation
- breach-of-trust-and-remedies
- tracing-and-following
- variation-of-trusts
- purpose-trusts-and-unincorporated-associations

### FLK2 criminal-law-and-practice (11 topics remaining)

- sexual-offences
- theft-and-related-offences
- fraud
- criminal-damage
- defences
- inchoate-offences
- parties-to-offences
- police-investigation-and-pace
- bail-charging-and-disclosure
- trial-procedure-and-sentencing
- appeals-and-youth-justice

## Resume

Regenerate per-batch authoring briefs from the completed parts and remaining topic lists above. Use at most 2-3 concurrent authoring subagents to avoid model proxy queue limits. Each part must pass `node scripts/study-validate.mjs` (errors) and then `node scripts/study-validate.mjs --strict` once all 161 topics are covered. See `STUDY_PROGRESS.md` for batch-level author notes and caveats.

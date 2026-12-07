_Updated 2026-12-07 08:15 UTC. Push at most one or two times a day; commit locally in batches and push when the build passes._

### Round: generic timelines and the accounts block

**Built**
- 42 verified. Solicitors accounts now has four: interest, withdrawals, mixed payments, shortfall; plus agency disbursements and the interest-policy question once their second approval lands.
- The SDLT deadline question is verified after two reviewers caught the £100/£200 penalty split.
- Two timeline questions verified: notice to complete (23 November 2026) and personal injury limitation (28 February 2027).

**In flight**
- Generic timeline refactor: `src/simulators/timelines/` holds per-subject event libraries (dispute resolution 21 events, property, accounts, income tax, wills, contract), a shared types file, bank holidays and an engine; `TimelineSim.tsx` is being rewired to instantiate a library from a question binding.
- Two deepseek reviewers on the glm-authored agency and interest questions.

**Next**
1. Green build, then promote whatever is ready.
2. Push the batch (one push).
3. Add the account and tax scenarios to the timeline bindings once the renderer is generic.
### Round: five-option conversion and the independence rule

**Watch out: briefs have carried three bad inputs.** The orchestrator's own briefs contained
wrong rule numbers for the SRA Accounts Rules, a case that does not exist ("R (Pantellerite)"),
and two topic ids that are not in the taxonomy. Every author caught them, which is the protocol
working — but it means an authority or topic id named in a brief is a lead, not a fact. Check it
against the source or the taxonomy before relying on it.

**Done and pushed**

- Five options (A–E) is now required by the validator, schema and `q:new`; the ten questions
  verified before the change carry `optionsStandard: 4` and stay at four, at the user's choice.
- All nine pending questions are converted to five options. Each conversion bumped `revision`, so
  earlier reviews are stale by design.
- Review independence now compares **model families**, not identity strings. A same-family approval
  counts as one vote and never as the second. See `familyOf()` and `approvalIsIndependent()` in
  `scripts/lib.mjs`.
- Promoted: six FLK2 seeds, four FLK1 questions, then the theft question on two cross-family
  approvals. Eleven verified in total.

**Verifiers that have reported on the current revisions**

| Question | Rev | Independent approvals | Same-family | Note |
| --- | --- | --- | --- | --- |
| theft (`flk2-criminal-law-and-practice-0002`) | 2 | 2 | 0 | promoted |
| HRA (`flk1-constitutional-and-administrative-law-and-eu-law-0001`) | 3 | 2 | 0 | promoted (verifier-14, verifier-20) |
| legal services | 3 | 2 | 1 | promoted (verifier-19, verifier-20) |
| business law (`flk1-business-law-and-practice-0001`) | 2 | 2 | 0 | promoted (verifier-12, verifier-23) |
| contract-0001 | 3 | 2 | 0 | promoted (verifier-12, verifier-23) |
| contract-0002 | 2 | 1 | 1 | verifier-18 approve (cross-family); one more needed |
| legal system (`flk1-legal-system-0001`) | 2 | 1 | 0 | verifier-12 approve |

**Still running when this was written**

- `Second verify contract-0002 + legal system` (deepseek verifier-24) — legal system; contract-0002 done.
- `Second verify FLK2 land + wills` (deepseek verifier-25) — land-law-0002, wills-0002.
- `Second verify trusts-0002` (deepseek verifier-26).
- `Second verify property-0002` (deepseek verifier-27).
- `Verify FLK2 criminal + accounts trio` (deepseek verifier-28 and glm verifier-29).
- `Deepseek verify criminal + accounts` (verifier-30).
- `Deepseek verify land + trusts + property` (verifier-31).
- `Deepseek verify FLK1 new trio` (verifier-32) and `Glm verify FLK1 new trio` (verifier-33).

Authored but not yet reviewed: FLK1 tort-0003/0004 and dispute-0003 are still being written;
FLK1 legal-services-0002/0003 and con-0002 are in; FLK2 criminal-0003/0004 and accounts-0002 are in.

**Next, in order**

1. Collect the two deepseek verifier batches, run `npm run q:promote`, `npm run data`, `npm run build`.
2. Get a cross-family approver for contract-0002 and legal services, whose only reviews are
   same-family.
3. Promote land-law-0002 and wills-0002 once each has two independent approvals.
4. Then breadth: one question per uncovered topic, FLK1 Contract, Legal System, Business Law, Legal
   Services and Constitutional/Administrative still have zero verified questions.

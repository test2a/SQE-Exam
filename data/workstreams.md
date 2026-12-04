_Updated 2026-12-04 07:10 UTC by the orchestrating session. Keep the newest round at the top._

### Round: five-option conversion and the independence rule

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

- `Second verify FLK1 rev set` (deepseek) — business law, contract-0002, legal system, contract-0001.
- `Verify FLK2 revision set` (deepseek) — land-law-0002, wills-0002.
- `Cross-family verify contract-0002` (deepseek verifier-18).
- `Second independent HRA + legal services` (glm verifier-20).
- `Author FLK1 contract + legal system` (deepseek author-11) — contract-0003, legal-system-0002.
- `Author FLK2 property + land topics` (glm author-12) — property-0002, land-0003, trusts-0002.

**Next, in order**

1. Collect the two deepseek verifier batches, run `npm run q:promote`, `npm run data`, `npm run build`.
2. Get a cross-family approver for contract-0002 and legal services, whose only reviews are
   same-family.
3. Promote land-law-0002 and wills-0002 once each has two independent approvals.
4. Then breadth: one question per uncovered topic, FLK1 Contract, Legal System, Business Law, Legal
   Services and Constitutional/Administrative still have zero verified questions.

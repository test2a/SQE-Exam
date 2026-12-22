# Study tools — authoring progress log

Last paused: 2026-12-22. Queue state is in `STUDY_QUEUE.md`. Framework and rules are in
`agents/STUDY.md`.

## Status summary

- 268 study tools in 10 completed subject parts, covering 67 of 161 topics; every covered topic has
  all four tool types (guide, chart, flowchart, flashcards).
- All 268 tools pass `node scripts/study-validate.mjs` with 0 errors.
- The authoring queue was compacted after model-proxy queue limits and agent cancellations; no
  further authoring subagents are running.

## Completed batches

| Batch | File | Topics | Tools | Author verification notes |
| --- | --- | ---: | ---: | --- |
| 1 | `data/study-tools/flk1-business-law-and-practice-a.json` | 7 | 28 | Business vehicles through board/shareholder decisions; validator clean. |
| 2 | `data/study-tools/flk1-business-law-and-practice-b.json` | 6 | 24 | Shares through business ethics/AML; validator clean. |
| 4 | `data/study-tools/flk1-dispute-resolution-b.json` | 7 | 28 | Recovered after /tmp wipe. Summary judgment through litigation ethics. Authority URLs omitted; current CPR numbering (Parts 24, 36, 44, 45, 52), Arbitration Act 2025 (in force 1 August 2025, SI 2025/905), current SRA Code numbering/title (11 April 2025) and insolvency thresholds checked. |
| 5 | `data/study-tools/flk1-contract-a.json` | 8 | 32 | Formation through misrepresentation. No authority URLs included (none verified at authoring time). Notes: UCTA 1977 s 12 was omitted by CRA 2015; consumer test covered under CRA 2015 ss 2 and 61; DMCCA 2024 subscription regime not in force at 2026-12-14 (starts 1 January 2027). |
| 6 | `data/study-tools/flk1-contract-b.json` | 7 | 28 | Mistake through agency. No authority URLs included. C(RTP)A 1999 ss 2 and 6 checked against statute text; Commercial Agents Regs 1993 included for agency. |
| 7 | `data/study-tools/flk1-tort-a.json` | 6 | 24 | Negligence duty through employers/vicarious liability. Statute URLs point to legislation.gov.uk but direct fetch proxy was unreliable, so statutory text was cross-checked against indexed legislation text; case citations checked from knowledge/context. |
| 8 | `data/study-tools/flk1-tort-b.json` | 5 | 20 | Nuisance through tort remedies. Authority URLs omitted because legislation.gov.uk fetches failed. Current-law points included: Rubis Bahamas Ltd v Russell [2026] UKPC 9 (Privy Council, persuasive), R v McCafferty [2026] UKSC 20, Crime and Policing Act 2026 s 96 (in force 29 June 2026) inserting Limitation Act 1980 ss 11ZA-11ZB, bereavement award £15,120. |
| 12 | `data/study-tools/flk1-legal-services-a.json` | 7 | 28 | SRA framework through complaints. Checked current SRA Standards and Regulations: Code in force 11 April 2025 with revised paragraph numbering and RSLs in the individual Code title; Legal Ombudsman Scheme Rules (April 2023) including 8-week stage, time limits, £50,000 cap; SRA Transparency/conflicts/termination guidance and COLP/COFA duties at paras 9.1/9.2. Proposed separation-of-compliance-roles changes paused October 2026, not treated as law. |
| 14 | `data/study-tools/flk2-property-a.json` | 8 | 32 | Instructions through completion/post-completion. Notes: Law Society Formulae A/B/C current; draft Code for signing/exchanging contracts 2024 not in force as at 2026-12-14; 8% Law Society interest rate effective 5 November 2026; planning enforcement changes in England from 25 April 2024 (Wales retains 4-year limits); TA6 6th ed/TA7 5th ed (2025), TA10 3rd ed, TA13 4th ed; some Law Society guidance citations omit URLs where no stable page was verified. |
| 23 | `data/study-tools/flk2-criminal-a.json` | 6 | 24 | Actus reus through non-fatal offences. Includes R v Field [2026] UKSC 41 (2 December 2026) on causation; Law Commission homicide consultation (June 2026) noted as proposal, not law. Statute URLs use canonical legislation.gov.uk paths; case URLs omitted where unverified. |

## Recovered / partial progress

- Batch 4 (FLK1 dispute resolution part B) was recovered and completed after the /tmp wipe:
  `data/study-tools/flk1-dispute-resolution-b.json` contains all 28 tools for its 7 topics
  (summary-judgment-and-strike-out, settlement-and-part-36, costs-and-enforcement, appeals,
  adr-and-mediation, arbitration, litigation-ethics). Author notes: authority URLs omitted rather
  than risk unverified links; current CPR numbering checked (Parts 24, 36, 44, 45 and 52);
  Arbitration Act 2025 (commencement 1 August 2025, SI 2025/905) checked; current SRA Code
  paragraph numbering and title (in force 11 April 2025) checked; insolvency thresholds GBP 5,000
  bankruptcy and more than GBP 750 company statutory demand checked.

## Paused / pending batches

| Batch | Subject area | Status |
| --- | --- | --- |
| 3 | FLK1 Dispute Resolution part A | Cancelled — no file written |
| 9 | FLK1 Legal System | Cancelled — no file written |
| 10 | FLK1 Constitutional & Administrative/EU part A | Failed — model proxy queue full |
| 11 | FLK1 Constitutional & Administrative/EU part B | Cancelled — no file written |
| 13 | FLK1 Legal Services part B | Cancelled — no file written |
| 15 | FLK2 Property part B | Cancelled — no file written |
| 16 | FLK2 Wills part A | Cancelled — no file written |
| 17 | FLK2 Wills part B | Failed — model proxy queue full |
| 18 | FLK2 Solicitors Accounts | Cancelled — no file written |
| 19 | FLK2 Land Law part A | Cancelled — no file written |
| 20 | FLK2 Land Law part B | Cancelled — no file written |
| 21 | FLK2 Trusts part A | Cancelled — no file written |
| 22 | FLK2 Trusts part B | Cancelled — no file written |
| 24 | FLK2 Criminal Law part B | Cancelled — no file written |
| 25 | FLK2 Criminal Law part C | Cancelled — no file written |

Remaining topic ids for each subject are listed in `STUDY_QUEUE.md`.

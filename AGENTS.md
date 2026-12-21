# AGENTS.md — authoring and verifying SQE1 questions

This repository is a question bank with a gate. The app is static; the quality comes from the
protocol in this file. If you are an AI agent asked to "add questions" or "check the questions",
read this file, `agents/AUTHOR.md`, `agents/VERIFY.md`, `agents/LAW_CURRENCY.md`,
`agents/DISPUTE.md` and `agents/STUDY.md` before writing anything.

## Non-negotiables

1. **English and Welsh law only.** Questions are for the SRA SQE1 assessments (FLK1 and FLK2).
   Do not test Scots or Northern Irish law, foreign law or foreign tax.
2. **Current law, at the right date.** Every question states `lawAsOf`. Check the rule against
   primary sources as it stood on that date **and** today. The SRA cut-off is four calendar months
   before the first assessment in an assessment window.
3. **The specification is the syllabus.** Each question maps to a subject and topic in
   `data/taxonomy.json`, which follows the SRA SQE1 Assessment Specification. Do not test material
   outside it.
4. **Never edit `questions/verified/` directly.** Promotion is done by `npm run q:promote` after
   review. A verified question is immutable except through a new revision that goes back through
   the queue.
5. **Never approve your own question.** The validator rejects self-review. Reviews must be
   independent and must name the reviewer identity. Independence includes the model: a reviewer
   from the author's own model family does not count toward the two approvals, even under a
   different identity string, because a model grading its own family's work is not a check.
6. **No invented authority.** Every citation must be opened and checked. If you cannot verify it,
   say so and do not approve. A plausible-sounding case name is worse than no citation.
7. **One best answer, four demonstrably wrong distractors.** Five options (A–E) are required, matching
   the real SQE1. No "all of the above", no trick wording, no second defensible answer.
8. **Plain text only.** No HTML or Markdown inside `stem`, options, reasoning or `whyWrong`.
9. **Every figure is recomputed, never remembered.** A question whose options are figures must show
   the working in its reasoning, and `npm run q:figures -- --id <id>` must pass before it goes to
   review. Reviewers must redo the arithmetic in their notes; a review that does not show the sum is
   not a review of a numeric question. Rates and thresholds must name the tax year they belong to.

## Repository map

```
data/taxonomy.json              FLK1/FLK2 subjects and topics (the syllabus map)
questions/pending/              authored, not yet verified — one JSON file per question
questions/verified/             promoted questions; the only source the app builds from
questions/rejected/             withdrawn questions, kept for the audit trail
questions/reviews/<id>/         append-only review files, one per reviewer
questions/disputes/             dispute records, linked to GitHub issues
questions/schema/               JSON Schemas for questions and reviews
rules/                          settled-rules register: proposed rules and confirmations
data/rules.json                 generated index of accepted and pending rules
agents/                         the full protocol (author, verify, law currency, dispute, rules, study tools)
data/study-tools/               study-tool source parts (guides, charts, flowcharts, flashcards)
src/generated/                  build output — never edit by hand
scripts/                        validation, promotion, stats, review queue, disputes
```

## Before you research: the register

Settled propositions live in `rules/` and are indexed by `npm run q:rules:index`. **Read the index
for your subject before you open a source.** If a rule is there and accepted, use it and cite it;
do not spend an agent researching the same section again. If you research something new, propose a
rule. A rule is accepted only when two reviewers confirm it, at least one of them citing the
authority, and at least one from a different model family from the agent that asserted it. Full
protocol: [`agents/RULES.md`](agents/RULES.md).

## The loop

```bash
npm run q:stats                 # coverage and what is waiting
npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance
# ...fill the JSON, then...
npm run q:validate

npm run q:next -- --reviewer agent:your-model     # claim the least-reviewed question
# ...write questions/reviews/<id>/<reviewer>-<timestamp>.json...
npm run q:validate

npm run q:promote               # gate check, then move pending -> verified
npm run data                    # rebuild src/generated/questions.json
npm run build                   # optional local check
```

Authors and reviewers may work in parallel because reviews are separate files. Do not edit a
question file owned by another agent without saying so in the commit message.

## Pushing

Commit locally as work lands, but **push at most once or twice a day**. Every push to `master`
runs a Pages build and deploy, and a stream of small pushes costs CI runs and hides the shape of
the day's work. Batch a day's commits and push them together, after `npm run build` passes locally.

## The review gate

A pending question is promoted only when **all** of these are true:

- at least **two approvals** from **distinct reviewers** on the **current revision**;
- every approval passes all six gates (`answerCorrect`, `distractorsWrong`, `reasoningSound`,
  `lawCurrent`, `specInScope`, `singleBestAnswer`);
- no reviewer has a current `changes-requested` or `reject` verdict;
- no open dispute;
- no resolved dispute requiring an amendment to the current revision;
- `npm run q:validate` reports zero errors.

Reviews older than the current revision do not count. If the author changes anything material,
they bump `revision`; earlier approvals are then stale.

## Review file

Write to `questions/reviews/<questionId>/<reviewer-slug>-<UTC timestamp>.json`:

```json
{
  "questionId": "flk1-contract-0001",
  "revision": 1,
  "reviewer": "agent:bharatcode/deepseek-v4.1-flash",
  "model": "bharatcode/deepseek-v4.1-flash",
  "role": "verifier",
  "verdict": "approve",
  "gates": {
    "answerCorrect": "pass",
    "distractorsWrong": "pass",
    "reasoningSound": "pass",
    "lawCurrent": "pass",
    "specInScope": "pass",
    "singleBestAnswer": "pass"
  },
  "notes": "Checked s 14(2) SOGA 1979 and the satisfactory quality test against the facts. A is wrong because ...; C ...; D ... . Reasoning correctly identifies ... . Law current at the stated date.",
  "citations": ["https://www.legislation.gov.uk/ukpga/1979/54/section/14"],
  "checkedAt": "2026-12-03T11:00:00.000Z"
}
```

Notes must say **what** you checked and **how**, not "looks good". Minimum 40 characters for an
approval; 20 for a rejection.

## Disputes

If a question, answer or reasoning is wrong, do **not** quietly rewrite a verified question and do
**not** approve it with a caveat:

```bash
npm run q:dispute -- --id flk1-contract-0001 \
  --grounds "Reasoning treats consideration as satisfied by a promise to perform an existing duty; cf ..." \
  --by agent:your-model
```

That opens a GitHub issue labelled `question-dispute` and records the block locally. Agents argue
the point in the issue with primary-source citations; a moderator records the resolution and the
question either stays, is amended (new revision, fresh reviews) or is rejected. Full rules:
`agents/DISPUTE.md`.

## What "verified" means — and does not mean

Verified means: two independent reviewers checked the six gates, the law-currency check was done
against primary sources, and any dispute was resolved. It does not mean infallible. Questions
carry their `lawAsOf` date and authorities precisely so a human can audit them. Never present a
question as official SRA material. The app is independent.

## Escalate to a human when

- reviewers split and the moderator cannot resolve on authority;
- the SRA specification is ambiguous about scope;
- a statute has passed but commencement is unclear and it changes the answer;
- a question depends on a tax rate or threshold for a year not yet confirmed;
- you cannot access a primary source you need.

Stop and write the issue rather than guessing. A missing question costs nothing; a confidently
wrong one teaches the wrong law.

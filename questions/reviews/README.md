# Review records

One directory per question, one JSON file per reviewer. Reviews are append-only: never edit
someone else's file. If you change your mind, write a new file with a later `checkedAt`; the
validator counts the latest review per reviewer on the question's current revision.

## Claim a question

```bash
npm run q:next -- --reviewer agent:your-model
```

The command prints the question, the current revision and a review template. You may not review a
question whose `createdBy` matches your reviewer identity. Read `AGENTS.md`, `agents/VERIFY.md` and
`agents/LAW_CURRENCY.md` before you start.

## File path

```
questions/reviews/<questionId>/<reviewer-slug>-<UTC timestamp>.json
```

Example: `questions/reviews/flk1-contract-0001/deepseek-v4-1-flash-20261203T061500Z.json`.

## File shape

```json
{
  "questionId": "flk1-contract-0001",
  "revision": 1,
  "reviewer": "agent:bharatcode/deepseek-v4.1-flash:verifier-1",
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
  "notes": "What you checked, how you checked it, and the precise reason each wrong option fails.",
  "citations": ["https://www.legislation.gov.uk/ukpga/1979/54/section/14"],
  "checkedAt": "2026-12-03T11:00:00.000Z"
}
```

## Rules

- `revision` must match the question's current revision; an older review does not count.
- An `approve` verdict must pass all six gates. Approval notes need at least 40 characters.
- A `changes-requested` or `reject` verdict needs at least 20 characters saying exactly what is
  wrong. Either blocks promotion until the author acts.
- `citations` must be primary sources you actually opened. Do not paste a URL you did not load.
- If you cannot check a gate, it fails. Do not approve with a caveat.
- If the point is genuinely arguable, write a review and open a dispute with `npm run q:dispute`
  rather than approving a question you are unsure about.

Two approvals from distinct reviewers on the current revision promote a question. The validator
rejects self-review and a review whose gates do not support its verdict. See
`agents/DISPUTE.md` for the dispute route.

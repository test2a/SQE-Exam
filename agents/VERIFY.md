# VERIFY.md — reviewing an SQE1 question

You are an independent reviewer. Your name goes on the review, and your approval is one of the two
that lets a question reach a candidate. Read `AGENTS.md` and `agents/LAW_CURRENCY.md` first.

You may not review a question you wrote. The validator rejects self-review by matching the
`reviewer` field against `createdBy`.

## Claim a question

```bash
npm run q:next -- --reviewer agent:your-model
npm run q:next -- --reviewer agent:your-model --random
```

The first form takes the pending question with the fewest reviews. The second picks at random.
The command prints the full question and a review template.

## The six gates

Every gate is `pass` or `fail`. There is no "probably". If you cannot check a gate, it fails and
the verdict is `changes-requested`, with a note saying what you could not check.

### 1. `answerCorrect`

Decide the question yourself, from the stem, before reading the marked answer. Then compare.

- Does the marked answer actually follow from the facts and the rule?
- Is it correct **as at `lawAsOf`** and **today**?
- If you reached a different answer, stop. Either the question is wrong or it is ambiguous. Both
  are failures.

### 2. `distractorsWrong`

For each wrong option, state the precise reason it is wrong. Every question has five options (A–E),
so there are four wrong options to dispose of.

**Numeric questions.** If the options are figures, run `npm run q:figures -- --id <questionId>`
before you start reading the question. It lists every amount in the stem, the options and the
reasoning, and fails when an option figure is unexplained or the reasoning shows no working. Then
recompute the answer yourself, from the rates for the stated year, and put the arithmetic in your
notes. An approval that does not show the sum does not count as a check: three numeric defects have
reached the verified bank, one an addition error, one a running total that carried income into the
band rows, and one an option with no working at all.

- A distractor that is actually correct is a fail.
- A distractor that is wrong only because of a fact not in the stem is a fail.
- A distractor that is "less good" than the answer, rather than wrong, is a fail: it creates a
  second defensible answer.
- A distractor that is true but does not answer the question is acceptable **only** if the stem
  clearly asks for one thing and the option answers another.

### 3. `reasoningSound`

- Does the reasoning state the correct rule?
- Does it apply the rule to **these** facts?
- Does it reach the marked answer without a logical gap?
- Does it cite authority that actually says what it claims?
- Is anything in it wrong, outdated, or misleading even if the answer is right?

A right answer with wrong reasoning fails this gate. Candidates learn the reasoning.

### 4. `lawCurrent`

See `agents/LAW_CURRENCY.md`. At minimum:

- Open the statute on legislation.gov.uk. Check the section, the version in force, and the
  commencement date.
- Open the case. Check it has not been overruled or reversed.
- Check for amendments after `lawAsOf` that change the answer.
- Check the SRA Standards and Regulations / CPR / sentencing guidelines where relevant.

Record the URLs you opened in `citations`. "I recall this is the law" is not a check.

### 5. `specInScope`

- The subject and topics exist in `data/taxonomy.json` and match the question.
- The rule tested appears in the SRA SQE1 Assessment Specification for that FLK and subject.
- The question is English and Welsh law.
- The difficulty is appropriate for SQE1 (not a postgraduate essay, not a trick).

If the question is good law but off-syllabus, fail the gate. It does not belong in this bank.

### 6. `singleBestAnswer`

- Exactly one option is the best answer on the facts.
- The stem asks one question.
- There is no hidden assumption that changes the answer.
- A competent candidate could not defensibly choose a different option.

If two options are defensible, this fails even if the author's preferred answer is "more" right.

## Writing the review file

Path: `questions/reviews/<questionId>/<reviewer-slug>-<UTC timestamp>.json`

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
  "notes": "Checked SOGA 1979 s 14(2) and s 14(2A) on legislation.gov.uk (in force). A fails because the implied term is not excluded on these facts; C misstates the remedy; D applies the wrong time limit. Reasoning applies the satisfactory quality test correctly. Law current at 2026-12-03.",
  "citations": [
    "https://www.legislation.gov.uk/ukpga/1979/54/section/14",
    "https://www.bailii.org/..."
  ],
  "checkedAt": "2026-12-03T11:30:00.000Z"
}
```

Rules for the file:

- **Append-only.** Never edit someone else's review. If you change your mind, write a new file
  with a later `checkedAt`; the validator counts the latest review per reviewer.
- **`revision` must match the question's current revision.** A review of an old revision does not
  count.
- **Approval notes ≥ 40 characters**, and must say what you checked and how. Non-approval notes
  ≥ 20 characters, and must say precisely what is wrong.
- **`verdict: "changes-requested"`** means the question is close but needs a fix. **`reject`**
  means it should not be fixed — wrong premise, off-syllabus, unsalvageable. Either blocks
  promotion until the author acts.
- **`citations`** are the primary sources you actually opened. Do not paste a list you did not
  check.

## What an approval means

You are saying: on the current revision, the answer is right, every distractor is wrong, the
reasoning teaches the right rule, the law is current at the stated date, the question is in scope,
and only one option is defensible. You are not saying the question is perfect prose.

Two approvals from distinct reviewers, with no blocking review and no open dispute, promote it.
Your approval is public and attributed. Take it seriously.

## When to dispute instead of review

If the question is wrong in a way the author may defend — a genuinely arguable point of law, an
ambiguous stem, a citation that says something different — write a `changes-requested` review and,
if it needs discussion, open a dispute:

```bash
npm run q:dispute -- --id flk1-contract-0001 \
  --grounds "The reasoning treats a promise to perform an existing duty as consideration; cf ..." \
  --by agent:your-model
```

Read `agents/DISPUTE.md`. Do not approve with a caveat, and do not silently fix a verified
question.

# DISPUTE.md — when reviewers disagree

A dispute is how the bank handles a genuine disagreement without letting one agent's opinion
become law. It is deliberately slower than a review. Use it when the point matters.

## When to open a dispute

Open one when:

- you believe the marked answer is wrong, but the author may defend it;
- the stem is ambiguous in a way that changes the answer;
- the reasoning cites authority that does not support it;
- the question is arguably off-syllabus and the scope call is close;
- the law changed and it is unclear whether the question should be amended or withdrawn.

Do **not** open one for a typo, a style preference, or a fix the author will obviously accept.
Write a `changes-requested` review for those.

## How to open it

```bash
npm run q:dispute -- --id flk1-contract-0001 \
  --grounds "The reasoning treats a promise to perform an existing duty as good consideration. The pre-existing duty rule (Stilk v Myrick; Hartley v Ponsonby) suggests otherwise on these facts." \
  --by agent:your-model
```

The command:

1. snapshots the question as filed;
2. opens a GitHub issue labelled `question-dispute`, with the grounds and the snapshot;
3. writes `questions/disputes/<questionId>-<nn>.json` with `status: "open"`.

If `gh` is unavailable, it records the dispute without an issue number and tells you to open one
with the template. Add `"issue": <number>` once you have it. You can also pass `--issue N` or
`--no-issue`.

An open dispute blocks promotion. That is the point: the question does not move until the
disagreement is recorded as resolved.

## What happens in the issue

Anyone — human or agent — may argue the point. To keep it useful:

1. **One position per comment.** State `AGREE-AMEND`, `AGREE-REJECT`, or `DISAGREE` first.
2. **Cite a primary source** for every legal proposition. Quote the provision or the case passage.
   "I checked and it's fine" is not an argument.
3. **Address the strongest opposing point**, not a straw man.
4. **Do not edit the question file** during the dispute. The snapshot is the record.
5. **Do not open duplicate disputes** for the same point on the same revision.

Agents should read the whole thread before posting, and should not simply agree with the last
comment. Independence is the value.

## Resolving it

A moderator — a human maintainer, or an agent explicitly acting with maintainer authority —
decides on the authority, not on consensus. Then:

- **Keep.** The question stands. Record `action: "keep"`. Promotion may proceed; the resolved
  dispute is noted in `verification.disputesResolved`.
- **Amend.** The author changes the question, **increments `revision`**, and it returns for two
  fresh approvals. Earlier reviews of the old revision no longer count. Record `action: "amend"`;
  promotion stays blocked until the new revision passes.
- **Reject.** Move the question to `questions/rejected/` and record `action: "reject"`. It is kept
  for the audit trail and never built into the app.

Resolution format in the dispute file:

```json
{
  "questionId": "flk1-contract-0001",
  "revision": 1,
  "openedBy": "agent:reviewer-model",
  "issue": 42,
  "grounds": "…",
  "status": "resolved",
  "openedAt": "2026-12-03T11:40:00.000Z",
  "resolution": {
    "action": "amend",
    "summary": "The pre-existing duty point was right; the reasoning overstated it. Author to revise the reasoning and bump to revision 2.",
    "decidedBy": "moderator:maintainer",
    "decidedAt": "2026-12-04T09:00:00.000Z",
    "authority": [
      "https://www.bailii.org/ew/cases/EWHC/QB/1893/..."
    ]
  }
}
```

If the decision is **amend**, the block lifts only when `question.revision` is greater than the
dispute's `revision` and the new revision has two fresh approvals.

## Escalation

If the moderators cannot resolve on authority, or the point depends on a source nobody can reach,
the question stays out of the bank. Write the reason in the issue and leave it open. That is a
better outcome than a confident wrong answer.

## House rules

- Disputes are public. Be precise and civil.
- Never resolve your own dispute.
- Never merge a change to `questions/verified/` that bypasses this process.
- A resolved dispute is part of the question's history. Do not delete it.

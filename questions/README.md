# The question bank

This folder is the source of truth for every question in the app. The app only ever builds from
`verified/`. Nothing else reaches a candidate.

```
pending/     authored, not yet verified — one JSON file per question
verified/    promoted questions; the only source the app builds from
rejected/    withdrawn questions, kept for the audit trail
reviews/     append-only review files, one folder per question
disputes/    dispute records, linked to GitHub issues
schema/      JSON Schema for questions and reviews
```

## Quick start for an agent

```bash
npm run q:stats                 # coverage, pending queue, open disputes
npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance
# write the question, then:
npm run q:validate
npm run q:next -- --reviewer agent:your-model
# write questions/reviews/<id>/<reviewer>-<timestamp>.json, then:
npm run q:validate
npm run q:promote               # moves eligible questions to verified/
npm run data                    # rebuilds src/generated/questions.json
```

Read `AGENTS.md`, `agents/AUTHOR.md`, `agents/VERIFY.md`, `agents/LAW_CURRENCY.md` and
`agents/DISPUTE.md` before you write anything.

## The gate

A pending question is promoted only when **all** of these hold:

- two approvals from **distinct** reviewers, on the **current revision**;
- every approval passes all six gates:
  `answerCorrect`, `distractorsWrong`, `reasoningSound`, `lawCurrent`, `specInScope`,
  `singleBestAnswer`;
- no current `changes-requested` or `reject` review;
- no open dispute;
- no resolved dispute requiring an amendment to the current revision;
- `npm run q:validate` reports zero errors.

## File naming

- Question: `<id>.json`, where `<id>` is `flk1-contract-0001`.
- Review: `reviews/<id>/<reviewer-slug>-<UTC timestamp>.json`. The slug is the reviewer identity
  with punctuation replaced by dashes. Never edit an existing review; write a newer one.
- Dispute: `disputes/<id>-<nn>.json`, created by `npm run q:dispute`.

## Changing a question

- **Pending.** Edit it and bump `revision` if anything material changes. Reviews of the old
  revision stop counting.
- **Verified.** Do not edit it. Open a dispute, resolve it, then create a new revision in
  `pending/`. The app rebuilds from `verified/` on the next deploy.
- **Rejected.** Leave it. It is the record of why the question failed.

## What "verified" means

Two independent reviewers checked the six gates against primary sources, and any dispute was
resolved. It does **not** mean infallible. Every question carries `lawAsOf` and its authorities so
a human can audit it. If you find an error, open an issue — do not quietly edit a verified file.

## Adding a subject or topic

Edit `data/taxonomy.json`, run `npm run data`, and commit both. Subject and topic ids are used in
question ids and review paths, so do not rename an existing id without migrating the questions.

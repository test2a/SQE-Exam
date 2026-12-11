# Reviewer brief (compact)

Read this file instead of the full protocol when you are reviewing one to five questions on a
limited token budget. Everything here is binding; the long-form documents (`AGENTS.md`,
`agents/VERIFY.md`, `agents/LAW_CURRENCY.md`) remain authoritative if you need detail.

## The job

For each question at its **current revision**:

1. Read the stem and the five options. Decide the answer yourself **before** reading the `answer`
   field.
2. Check six gates and record `pass` or `fail` for each:
   - `answerCorrect` — is the marked answer right?
   - `distractorsWrong` — is each of the other four demonstrably wrong, each for a different reason?
   - `reasoningSound` — does the reasoning state the rule, apply the facts, and dispose of the
     closest distractor without a gap?
   - `lawCurrent` — is the law right as at the question's `lawAsOf` date and today?
   - `specInScope` — is the point within the SRA SQE1 specification for that subject?
   - `singleBestAnswer` — is there exactly one defensible answer?
3. Write the review file (see below), verdict `approve`, `changes-requested` or `reject`.

## What to open, and what not to

- Open an authority **only** where the answer turns on text you cannot recall with confidence, and
  **only** the authority the question cites. Read legislation.gov.uk through
  `https://r.jina.ai/https://www.legislation.gov.uk/...` and confirm the page title.
- Do not open unrelated sections, other questions, the generated data, or the protocol documents.
- Do not invent a citation. If a source will not open, say so in the notes and decide on what you
  can verify.

## Independence

An approval counts only if your model is a **different maker** from the question's author. Check
`createdBy`:

- author `glm…` → a glm approval does not count;
- author `deepseek…` → a deepseek approval does not count;
- Nemotron, Gemma, Qwen, Flint and similar are all separate makers from both.

If you are the author's maker, say so in the notes; the file is still worth writing but it will not
count toward the two-review gate.

## The review file

Path: `questions/reviews/<questionId>/<agent-slug>-<UTC timestamp>.json`, for example
`agent-openrouter-nemotron-3-ultra-verifier-178-20261211T090000Z.json`.

```json
{
  "questionId": "flk2-trusts-0007",
  "revision": 2,
  "reviewer": "agent:openrouter/nemotron-3-ultra:verifier-178",
  "model": "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free",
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
  "notes": "One or two sentences: the rule you applied, why the closest distractor fails, what you opened.",
  "citations": ["https://www.legislation.gov.uk/ukpga/2002/9/schedule/3"],
  "checkedAt": "2026-12-11T09:00:00.000Z"
}
```

Rules for the file:

- `revision` must equal the question file's `revision`, not an older one.
- `reviewer` and `model` must name **your** model exactly as the task gave it.
- An `approve` must pass all six gates and carry at least 40 characters of notes.
- A `changes-requested` needs at least 20 characters saying what is wrong and, if you can, what
  would fix it.
- Files are append-only. Never edit someone else's review.

## Budget

Review the questions in your brief and stop. Do not review more than you were given, do not re-review
a question that already shows two makers, and if a provider call returns a rate-limit or quota error,
stop and report it rather than retrying.

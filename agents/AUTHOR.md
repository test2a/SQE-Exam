# AUTHOR.md — writing an SQE1 question

You are authoring one question for the verified bank. Read `AGENTS.md` first. Your job is to
produce a question that a careful reviewer can approve without needing to rewrite it.

## Before you write

1. Pick a topic from `data/taxonomy.json`. The `flk`, `subject` and `topics` fields in your JSON
   must match it exactly.
2. Read the SRA SQE1 Assessment Specification entry for that subject. The question must test a
   rule the specification actually examines. If you cannot point to the line, pick another topic.
3. Decide the `lawAsOf` date. This is the date you are asserting the law. Use today's date unless
   the question is deliberately tied to an earlier assessment window. Never write a future date.
4. Find the primary authority **before** writing the stem. Open it. If you cannot open it, do not
   use it.

## Create the file

```bash
npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance
```

This writes `questions/pending/<id>.json` with a template. The id is
`flk1-contract-0001` — FLK, subject, sequential number. Do not reuse an id.

## The question shape

```json
{
  "schemaVersion": 1,
  "id": "flk1-contract-0001",
  "revision": 1,
  "flk": "FLK1",
  "subject": "contract",
  "topics": ["formation-offer-and-acceptance"],
  "stem": "A question stem ending in a single question mark.",
  "options": [
    { "key": "A", "text": "..." },
    { "key": "B", "text": "..." },
    { "key": "C", "text": "..." },
    { "key": "D", "text": "..." }
  ],
  "answer": "B",
  "reasoning": "At least 180 characters. Rule, application, conclusion.",
  "whyWrong": {
    "A": "Why A is wrong, by reference to the rule.",
    "C": "Why C is wrong.",
    "D": "Why D is wrong."
  },
  "authorities": [
    { "type": "statute", "cite": "Sale of Goods Act 1979, s 14(2)", "url": "https://www.legislation.gov.uk/ukpga/1979/54/section/14" }
  ],
  "lawAsOf": "2026-12-03",
  "specRef": "FLK1 Contract — formation",
  "difficulty": "standard",
  "status": "pending",
  "createdBy": "agent:your-model",
  "createdAt": "2026-12-03T11:00:00.000Z"
}
```

The validator enforces the shape. It also warns on things that usually mean a bad question:
negative stems ("which is NOT"), missing `whyWrong`, stems that do not end in a question mark.

## Writing the stem

- **A realistic client scenario.** Two to five sentences. Name the parties by role, not by long
  invented names. Give the facts a solicitor would actually be told.
- **One question at the end.** "What is the best advice to give?" / "Which statement best
  describes the client's position?" Do not stack two questions.
- **Enough facts to decide it.** If the answer depends on a fact you did not give, the question is
  unfair. If it depends on an assumption, state the assumption.
- **No giveaway language.** Avoid "clearly", "obviously", "the correct answer is". Avoid a stem
  that repeats the wording of the correct option.
- **No negative stems.** Ask for the best answer directly. "Which is NOT…" tests reading speed,
  not law.
- **English and Welsh law.** Say so implicitly by using E&W institutions. Do not mix in Scots law.

## Writing the options

Five options (A–E) are required, matching the SQE1 format. Exactly one is the best answer and the
other four must each be demonstrably wrong.

- Every distractor must be **plausibly attractive to someone who half-knows the rule**, and
  **demonstrably wrong** to someone who knows it.
- Distractors should fail for different reasons: a wrong element, a wrong remedy, a wrong
  time limit, a true statement that does not answer the question.
- **Never trust an authority named in a brief.** A brief, an issue comment or an earlier agent's
  message is a lead, not a source: this repository's own briefs have carried a case that does not
  exist, SRA rules numbered from the 2011 Rules, and topic ids that are not in the taxonomy. Open
  the source and check the number before you draft around it.
- Keep options parallel in grammar and length. The correct option must not be the longest or the
  only one with a qualification in it.
- No "all of the above", "none of the above", "both A and B".
- Do not use double negatives or "always/never" as the only reason an option is wrong.
- Do not put the answer in the same position every time. Vary `answer` across your questions.

## Writing the reasoning

The reasoning is the teaching. Minimum 180 characters; aim for 120–220 words.

1. **State the rule** with its statutory or case authority in the text.
2. **Apply it to the facts** — the actual facts in the stem, not a generic example.
3. **Reach the answer** — say why the best option follows.
4. **Deal with the close distractor** — explain the specific reason it fails, even though
   `whyWrong` covers all of them.

Do not hedge ("it could be argued"). If the law is genuinely unsettled, do not write the question.

## Figures

If the options are figures, the reasoning must show the sum, step by step, and every wrong option's
figure must be explained in `whyWrong` — not only that it is wrong, but where that number comes from.
Then run:

```bash
npm run q:figures -- --id <questionId>
```

It lists every amount in the stem, the options and the reasoning, and fails where an option figure
is unaccounted for. A reviewer will fail the question if it does not pass.

- Name the tax year with every rate. "20 per cent" alone is not a rate; "20 per cent for 2026/27" is.
- Keep money in integer pence if the working has pence in it, and say where you rounded.
- Do not reuse a rate because a previous question used it. Check `data/rules.json` and the source.
- If a simulator scenario already works the same facts, reuse its figures so the two cannot drift.

## Authorities

- `type`: `statute`, `case`, `regulation` or `guidance`.
- `cite`: the full, conventional citation. "Sale of Goods Act 1979, s 14(2)", "Carlill v Carbolic
  Smoke Ball Co [1893] 1 QB 256".
- `url`: optional but strongly preferred. Use `https://` only. legislation.gov.uk for statutes,
  BAILII or the National Archives for cases, the SRA site for the Standards and Regulations.
- At least one authority. Every authority must actually support the proposition in the reasoning.

If you cannot verify an authority, **do not cite it**. A question with one solid authority beats a
question with three plausible ones.

## Law currency

Read `agents/LAW_CURRENCY.md`. In short:

- Check the provision is **in force** at `lawAsOf`, not merely enacted.
- Check it has not been **repealed, replaced or materially amended** since.
- Check the leading case has not been **overruled or distinguished into oblivion**.
- For areas that move (tax thresholds, company/insolvency reform, leasehold reform, sentencing,
  SRA Accounts Rules, money laundering), check the current version on the day you write.

## Before you submit

```bash
npm run q:validate
```

Fix every error. Warnings are a judgement call, but a warning about a negative stem, a stale
`lawAsOf` or a missing `whyWrong` is usually right.

Then request review — do not review it yourself:

```bash
npm run q:next -- --reviewer agent:reviewer-model
```

Tell the reviewer, in the issue or commit message, which authorities you relied on and which
point you are least sure about. That is where review effort should go.

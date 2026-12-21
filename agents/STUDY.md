# Study tools — authoring and validation rules

The Study helper is an offline library of study tools mapped to the SQE1 taxonomy in
`data/taxonomy.json`. It follows the same legal and editorial rules as the question bank.

## Non-negotiables

1. **English and Welsh law only.** Every tool is for the SRA SQE1 assessments (FLK1 and FLK2).
2. **Current law at the stated date.** Every tool carries `lawAsOf`. Check the rule against primary
   sources as it stood on that date **and** today. Use the SRA cut-off date for the assessment
   window the tool is written for. Current content is stated as at 2026-12-14.
3. **Syllabus only.** Each tool belongs to one topic id from a subject in `data/taxonomy.json`.
4. **No invented authority.** Every tool needs at least one `authorities` entry. Open and verify
   each statute, rule, regulation or case. If a URL cannot be verified, omit `url` rather than
   invent one.
5. **Plain text only.** No HTML, markdown (`**`, `__`, `[text](url)`, headings with `#`), curly
   quotes, en/em dashes, or placeholder text. Use straight quotes, hyphens and `£` where needed.
6. **Four tool types per topic as a minimum:**
   - `guide` — narrative explanation in at least two sections (rule, exceptions/application,
     exam traps).
   - `chart` — comparison table with at least two columns and two rows (aim for 3–6 rows).
   - `flowchart` — at least three steps giving an exam decision or application path; optional
     `branches` for decision points.
   - `flashcards` — deck of at least two cards (aim for 4–6) for active recall.
   Extra tools of any type may be added where they help.

## File layout

Source parts live in `data/study-tools/<flk>-<subject>-<part>.json`:

```json
{
  "schemaVersion": 1,
  "flk": "FLK1",
  "subject": "tort",
  "lawAsOf": "2026-12-14",
  "reviewedAt": "2026-12-21",
  "tools": [
    {
      "id": "st-flk1-tort-negligence-duty-of-care-guide",
      "topic": "negligence-duty-of-care",
      "type": "guide",
      "title": "Duty of care: the Caparo test",
      "summary": "How the courts decide whether a duty of care exists.",
      "difficulty": "standard",
      "lawAsOf": "2026-12-14",
      "authorities": [
        { "type": "case", "cite": "Caparo Industries plc v Dickman [1990] 2 AC 605" }
      ],
      "content": {
        "sections": [
          { "heading": "The test", "body": "Plain text explanation." },
          { "heading": "Application", "body": "Plain text explanation." }
        ]
      }
    }
  ]
}
```

`npm run data` merges and validates every part into `src/generated/study-tools.json`. Never edit
the generated file by hand.

## Commands

```bash
npm run s:validate              # structural validation and coverage warnings
npm run s:validate -- --strict  # fail if any topic lacks one of the four types
npm run data                    # rebuild generated question and study-tool files
npm run build                   # typecheck and production build
```

## Reviewing a part

Check each tool against the same gates as a question: legal accuracy, scope, plain text, authority
currency and whether the tool actually helps a student answer SQE1 questions. A defective tool is
corrected at source and revalidated; do not patch the generated file.

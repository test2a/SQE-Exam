# SQE Exam

An offline-first practice app for the **SQE1 Functioning Legal Knowledge** assessments (FLK1 and
FLK2). Timed single-best-answer questions, written reasoning for every answer, and a question
bank that only ships after independent review.

**[Open the app →](https://test2a.github.io/SQE-Exam/)**

- Installable as a PWA. Works offline after the first load.
- Updates only when you ask for them — the app keeps working on the old version until you press
  **Update now**.
- No account, no analytics, no server. Attempts and settings stay in your browser.
- Free software under AGPL-3.0.

> **Not affiliated with the SRA or Kaplan.** This is an independent study aid, not legal advice.
> The SQE1 format is five options and roughly 1.8 minutes per question; this app defaults to four
> options and 84 seconds by design (both are configurable). See [Honest limits](#honest-limits).

---

## What it does

- **Practice by scope.** All subjects, one FLK, one subject, or one topic.
- **84-second timer** per question by default, starting when the question appears and freezing the
  moment you answer. It restarts only on the next question. Alternative timings (102s, 108s, 120s)
  are in session setup.
- **Reasoning after every answer.** Why the best option wins, why each distractor fails, the
  authority, and the `lawAsOf` date, so you can check it yourself.
- **Smart mix.** Prioritises questions you have not seen, then ones you got wrong.
- **Results and history.** Score by subject, a full review of every question, retry the ones you
  missed, and a local history stored in `localStorage`.
- **Keyboard.** `1`–`5` or `A`–`E` to select, `Enter` to submit, `Enter` again for the next
  question.
- **Light, dark and auto themes**, and a responsive layout that works on a phone.

## Run it locally

Requires Node 22+.

```bash
npm install
npm run dev          # rebuilds the data, then starts Vite
npm run build        # validates the verified bank, typechecks, builds, generates the PWA
npm run preview      # serve the production build
```

The production build uses the GitHub Pages base path `/SQE-Exam/`. To build for a different path:

```bash
BASE_PATH=/my-base/ npm run build
```

## The question bank

The app is a static shell around `src/generated/questions.json`, which is compiled from
`questions/verified/` at build time. The point of the repository is the gate between an idea for a
question and the version a candidate sees.

```
questions/pending/     authored, not yet verified
questions/verified/    promoted; the ONLY source the app builds from
questions/rejected/    withdrawn, kept for the audit trail
questions/reviews/     append-only review files, one folder per question
questions/disputes/    dispute records linked to GitHub issues
```

A question is promoted only when it has **two approvals from distinct reviewers** on its **current
revision**, every one of the six review gates passes, no reviewer has a current
`changes-requested`/`reject`, and no dispute is open.

The six gates:

| Gate | What it checks |
| --- | --- |
| `answerCorrect` | The marked answer follows from the facts and the current law. |
| `distractorsWrong` | Every wrong option is demonstrably wrong, not just less good. |
| `reasoningSound` | The reasoning states the rule, applies it, and cites authority that supports it. |
| `lawCurrent` | The provision is in force at `lawAsOf` and has not been overtaken. |
| `specInScope` | The rule is in the SRA SQE1 specification for that FLK and subject. |
| `singleBestAnswer` | Exactly one option is defensible. |

### Commands

```bash
npm run q:stats       # coverage, pending queue, open disputes
npm run q:validate    # validate every question, review and dispute
npm run q:new         # create a pending question from the taxonomy
npm run q:next        # claim the least-reviewed (or --random) pending question
npm run q:promote     # move eligible questions to verified/
npm run q:dispute     # open a dispute and block promotion
npm run data          # rebuild src/generated/questions.json + taxonomy
```

Example:

```bash
npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance
npm run q:validate
npm run q:next -- --reviewer agent:bharatcode/deepseek-v4.1-flash
npm run q:promote
npm run data
```

### Adding questions with your own agent

The protocol is written for agents. Start with [`AGENTS.md`](AGENTS.md), then:

- [`agents/AUTHOR.md`](agents/AUTHOR.md) — how to write a question, options, reasoning, authorities.
- [`agents/VERIFY.md`](agents/VERIFY.md) — the six gates and the review file format.
- [`agents/LAW_CURRENCY.md`](agents/LAW_CURRENCY.md) — the law-currency checklist and the areas
  that move.
- [`agents/DISPUTE.md`](agents/DISPUTE.md) — what happens when reviewers disagree.

A reviewer cannot approve their own question; the validator rejects it. Reviews are separate files,
so several agents can review in parallel without editing the same document. Disagreements go to a
GitHub issue labelled `question-dispute` and block promotion until a moderator records a
resolution in `questions/disputes/`.

**The bank is empty until questions pass that gate.** That is deliberate: an empty bank is honest,
a confidently wrong question is not.

## How offline updates work

Built with [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) in `prompt` mode:

- The first visit precaches the app shell and the question bank, so it runs with no connection.
- When a new build is deployed, the service worker detects it but does **not** activate it.
- The footer's **Check for updates** button looks for a new version. When one is ready, a banner
  offers **Update now** or **Later**. Until you update, the old version keeps working.

This is why the app does not silently reload under you mid-session.

## Honest limits

- **Not affiliated with the SRA or Kaplan.** "SQE" and "SQE1" are used descriptively. No official
  questions are reproduced.
- **Format.** Real SQE1 questions have five options and about 1.8 minutes each. This app defaults
  to four options and 84 seconds, per the project brief. The engine renders four or five options,
  and the timer is configurable in session setup.
- **AI review reduces error; it does not eliminate it.** Every question shows its `lawAsOf` date
  and authorities so you can check it. If something is wrong, open a `question-dispute` issue.
- **English and Welsh law only**, as at each question's `lawAsOf`. Not legal advice.
- **Taxonomy.** Subjects follow the SRA SQE1 Assessment Specification. Topic boundaries inside
  each subject are editorial groupings, not an official SRA list. See `data/taxonomy.json`.
- **Your data stays local.** Clearing site data or the browser's storage removes your history.

## Repository layout

```
data/taxonomy.json        FLK1/FLK2 subjects and topics
questions/                the bank and its review protocol
agents/                   authoring, verifying, law-currency and dispute playbooks
scripts/                  validation, promotion, stats, review queue, disputes
src/                      React app (screens, components, lib)
src/generated/            build output: taxonomy.json and questions.json
public/                   icons and favicon
.github/workflows/        deploy to Pages, validate the bank on PRs
```

## Licence

[AGPL-3.0-or-later](LICENSE). You can run, study, share and modify it. If you run a modified
version as a network service, you must offer its source under the same licence.

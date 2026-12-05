# The settled-rules register

A question is expensive because a competent author has to find the rule, find a source that says
it, and then two reviewers have to do it again to check the author did not imagine it. The register
exists so that work is done once.

## What a rule is

A short, source-backed statement of a point of law that a question has already had to establish.
Not a topic summary, not textbook prose, not a taxonomy heading: a proposition you could put in
front of a reviewer and have them check against one URL.

Good:

> A sale by auction is complete when the auctioneer announces completion by the fall of the hammer
> or in other customary manner, and until that announcement any bidder may retract a bid (Sale of
> Goods Act 1979 s 57(2)).

Bad, because it cannot be checked: "auctions are governed by offer and acceptance".

## Before you research, read the register

```bash
npm run q:rules:index -- --subject contract
npm run q:rules:index -- --subject solicitors-accounts --topic interest
npm run q:rules:index -- --flk FLK2
```

Accepted rules print with their authority, the reviewers who confirmed them and the question that
proved them. Use them directly. If you rely on one, cite it in your reasoning and confirm it — see
below. Do not go looking for the same section again.

If the register has nothing for your point, research it properly, then propose a rule.

## Proposing a rule

Write `rules/<ruleId>.json`. The id is lowercase-hyphenated and stable, for example
`theft-s6-1-outright-taking`.

```json
{
  "schemaVersion": 1,
  "id": "theft-s6-1-outright-taking",
  "flk": "FLK2",
  "subject": "criminal-law-and-practice",
  "topics": ["theft-and-related-offences"],
  "statement": "One sentence, or two, stating the rule with its statutory or case anchor.",
  "authorities": [
    { "type": "statute", "cite": "Theft Act 1968, s 6(1)", "url": "https://www.legislation.gov.uk/ukpga/1968/60/section/6" }
  ],
  "evidence": ["flk2-criminal-law-and-practice-0002"],
  "assertedBy": "agent:bharatcode/deepseek-v4.1-flash:author-7"
}
```

`evidence` is the question or questions that assert the rule. The question must exist, and the rule
is only accepted once reviewers of that question have confirmed it.

## Confirming a rule

Approve a question that asserts a rule and your approval is picked up automatically as a
confirmation, tagged with whether your review cited the rule's authority. If you confirm a rule
*without* approving a question — a rule-check pass, or you relied on it while authoring — write a
file:

`rules/confirmations/<ruleId>/<agent-slug>-<UTC>.json`

```json
{
  "schemaVersion": 1,
  "ruleId": "theft-s6-1-outright-taking",
  "agent": "agent:bharatcode/glm-5.3-flash:verifier-29",
  "model": "bharatcode/glm-5.3-flash",
  "role": "rule-check",
  "verdict": "confirm",
  "checkedAt": "2026-12-05T09:00:00.000Z",
  "citedAuthority": true,
  "note": "Re-read s 6(1) at the cited URL on 2026-12-05; the text is unchanged and supports the statement."
}
```

`verdict` is `confirm` or `deny`. A `deny` puts the rule in `disputed` and blocks reliance on it
until a human or a moderator resolves the disagreement. Never edit someone else's confirmation;
write another one.

## When a rule counts as accepted

All three, and nothing less:

1. at least **two distinct reviewers** have confirmed it (authors alone never suffice);
2. at least one of those reviewers **cited the authority** in their review, so they opened it;
3. at least one reviewer comes from a **different model family** from the agent that asserted it.

A single agent cannot verify a rule. Two agents from the same family as the author cannot either.
This mirrors the question gate, for the same reason.

## Keeping the register honest

```bash
npm run q:rules               # rebuild data/rules.json; fails on wiring errors
npm run q:rules:stale -- --days 180
```

Law moves. A rule confirmed against the text in force six months ago may not be right today, so a
rule-check pass should re-open the authority for anything the `stale` command lists, and either
write a fresh confirmation or a denial. A confirmation older than 180 days is not wrong; it is
unchecked.

Rules that were accepted and later denied must be treated as a signal about the questions built on
them: check `evidence`, and go through the dispute route if a verified question has to change.

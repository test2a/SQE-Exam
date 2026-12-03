# LAW_CURRENCY.md — checking that the law is current

Every question carries `lawAsOf`. That date is a promise: the answer and reasoning are correct
for English and Welsh law on that date. Currency is a review gate, not a footnote. This file is
the checklist reviewers and authors work through.

## The two dates

Check the law twice:

1. **As at `lawAsOf`.** The rule as it stood on the date the question claims.
2. **Today.** Whether anything since then changes the answer. A question that was right in 2024
   and wrong in 2026 must not be promoted in 2026.

If the law changed between the two, either update `lawAsOf` and the content, or drop the question.

## The SRA cut-off

The SRA assesses the law as at a cut-off date, four calendar months before the first assessment in
an assessment window. Questions written for a given window should not rely on law that changes
inside the four months before it. When in doubt, state the date and let the reviewer check it.

## Primary sources, in order

| What | Where | What to check |
| --- | --- | --- |
| Statutes | legislation.gov.uk | The section, the version in force, commencement, amendments |
| Statutory instruments | legislation.gov.uk | Made date, coming-into-force date, transitional provisions |
| Case law | BAILII, National Archives Find Case Law, official reports | That the case says what is claimed, and has not been overruled |
| SRA Standards and Regulations | sqe.sra.org.uk / sra.org.uk | Current edition, Accounts Rules, Code of Conduct |
| Civil Procedure Rules | justice.gov.uk | Current Parts and Practice Directions |
| Sentencing | sentencingcouncil.org.uk | Current guidelines |
| Tax | gov.uk | Rates and thresholds for the relevant year |
| Retained EU law | legislation.gov.uk | Assimilated law status after the REUL Act 2023 |

Secondary sources — textbooks, blogs, revision guides, another model's summary — are leads, not
authority. If you cannot open the primary source, you cannot pass `lawCurrent` on that point.

## Areas that move

Check these explicitly. They are where stale questions come from.

- **Tax.** Income tax bands, personal allowance taper, CGT rates and annual exempt amount, IHT
  nil-rate band and residence nil-rate band, SDLT/LTT/LBTT bands, corporation tax rates. A figure
  without a tax year is a defect.
- **Company and insolvency.** Companies Act commencement, register of overseas entities,
  wrongful/fraudulent trading thresholds, administration moratorium, restructuring plans.
- **Leasehold and property.** Leasehold reform, ground rent, enfranchisement, building safety,
  Renters' Rights Act implementation, EPC requirements.
- **Employment.** Minimum wage rates, statutory sick pay, unfair dismissal qualifying period,
  redundancy, TUPE, workers' status case law.
- **Retained EU law.** The Retained EU Law (Revocation and Reform) Act 2023 and assimilated law;
  do not describe pre-2024 EU-law supremacy as current without qualification.
- **Crime and sentencing.** Sentencing Council guidelines, statutory maximums, Domestic Abuse Act,
  Online Safety Act, Police, Crime, Sentencing and Courts Act commencement.
- **SRA Accounts Rules and money laundering.** Client money definitions, banking rules, AML
  regulations and guidance.
- **Civil procedure.** CPR updates, Online Procedure Rules, fixed recoverable costs extension,
  Damages Act rates.

## Red flags in a question

- A citation without a year, or with a year that predates a known reform.
- "Under the [Act]…" where the Act is not in force at `lawAsOf`.
- A tax figure without the tax year.
- A case cited for a proposition the case did not decide.
- A provision described as current when it has been repealed and replaced.
- An answer that depends on a commencement order nobody has checked.
- `lawAsOf` more than six months old with no re-check note.

The validator warns when `lawAsOf` is more than 180 days old, and errors when it is in the future.
A warning is a prompt to re-check, not a pass.

## When a primary source blocks automated access

legislation.gov.uk sits behind an AWS WAF challenge that may return `HTTP 202` with an empty body
to a plain HTTP client. If that happens, read the same page through a text-rendering proxy and
check that the returned title and URL match the page you asked for:

```bash
curl -sSL "https://r.jina.ai/https://www.legislation.gov.uk/ukpga/1979/54/section/14"
```

BAILII may present a bot check. Try the National Archives Find Case Law
(`https://caselaw.nationalarchives.gov.uk`) for judgments from 2003 onwards, or the court's own
site. For older cases, if no primary source will open, cite the case only if you can confirm it in
at least two independent reports (for example a court or Law Commission summary and a reputable
academic source), and say in your review notes exactly which sources you could and could not open.
Never paste a URL you did not load.

## Recording the check

In your review `notes`, say:

- which source you opened (with URL in `citations`);
- the version or date you saw;
- whether commencement was checked;
- whether anything after `lawAsOf` changes the answer.

Example:

> Opened SOGA 1979 ss 14(2), 14(2A) on legislation.gov.uk (version in force 1 October 2015).
> Checked Consumer Rights Act 2015 s 9 does not apply: claimant is not a consumer on these facts.
> No amendment after 2026-12-03 changes the answer. `lawCurrent` passes.

## If you cannot check it

Do not guess and do not approve with a caveat. Write a `changes-requested` review naming the
source you could not reach, and, if the point is arguable, open a dispute. A missing question
costs nothing. A confidently wrong one teaches the wrong law.

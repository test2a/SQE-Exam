# Income tax calculator — design document

Status: design draft for implementation. Investigation only; no application code.
Law checked: 5 December 2026. Tax year: **2026/27 (6 April 2026 to 5 April 2027)**.
Target: SQE1 FLK1, subject `business-law-and-practice`, topics
`business-taxation-income-and-corporation-tax` and `business-taxation-cgt-vat-and-paye`.
Document owner: simulator design subagent. This document is not SRA material and the calculator is
not tax advice.

---

## 1. Verification log

I opened every source below on **5 December 2026**, except where the "Opened?" column says
otherwise. "Read" means I read the passage in the returned page, not that I recognised the page.

| ID | Source | What I read | Opened? |
|---|---|---|---|
| S1 | GOV.UK, *Income Tax rates and Personal Allowances*, https://www.gov.uk/income-tax-rates | Current-year statement (6 April 2026 to 5 April 2027), PA £12,570, taper £1 per £2 over £100,000, zero at £125,140, E&W band table 20/40/45 | Yes |
| S2 | HMRC, *Income Tax rates and allowances for current and previous tax years* (updated 6 April 2026), https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past | The 2026/27 column for PA, income limit, dividend allowance, E&W bands, Scottish bands, dividend rates, and the 2025/26 comparator | Yes |
| S3 | GOV.UK, *Tax on dividends*, https://www.gov.uk/tax-on-dividends | Dividend allowance £500; rates from 6 April 2026: 10.75% / 35.75% / 39.35%; the £2,500 worked example | Yes |
| S4 | GOV.UK, *Tax on savings interest — How much is tax free*, https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free | Starting rate for savings £5,000, the £17,570 threshold and £1-for-£1 reduction; PSA £1,000 / £500 / £0; the two worked examples | Yes |
| S5 | GOV.UK, *Self-employed National Insurance rates*, https://www.gov.uk/self-employed-national-insurance-rates | 2026/27: profits of £7,105 or more → Class 2 treated as paid, not payable; Class 4 6% £12,570–£50,270 and 2% above; voluntary Class 2 £3.65/week below £7,105 | Yes |
| S6 | HMRC, *Rates and thresholds for employers 2026 to 2027* (published 30 January 2026, updated 1 December 2026), https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027 | PAYE thresholds; the England & Northern Ireland, Scotland and Wales band tables; Class 1 thresholds; Class 1 employee rates; Class 1A/1B 15% | Yes |
| S7 | GOV.UK, *National Insurance rates and categories*, https://www.gov.uk/national-insurance-rates-letters | Employee Class 1 table from 6 April 2026: 0% to £242/wk, 8% to £967/wk, 2% above; the £1,000/week worked example | Yes |
| S8 | HMRC, *Tax-free allowances on property and trading income* (last updated 8 May 2019), https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income | Trading allowance £1,000; full relief at or below £1,000; partial relief instead of expenses; not available on partnership income or from a connected employer/company | Yes |
| S9 | HMRC, *Personal Allowances: adjusted net income* (updated 30 May 2025), https://www.gov.uk/guidance/adjusted-net-income | ANI = total taxable income less grossed-up Gift Aid, grossed-up relief-at-source pension, gross pension and trading losses; "£1.25 for every £1" | Yes |
| S10 | GOV.UK, *Tax on your private pension contributions — Tax relief*, https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief | Relief at source: provider claims 20%; higher-rate claim 20% and additional-rate 25% additional relief; relief capped at 100% of earnings | Yes |
| S11 | GOV.UK, *Tax relief when you donate to a charity — Gift Aid*, https://www.gov.uk/donating-to-charity/gift-aid | 25p per £1; 4× tax-paid cap; higher-rate taxpayer claims the difference | Yes |
| S12 | Income Tax Act 2007, s 35, https://www.legislation.gov.uk/ukpga/2007/3/section/35 | PA £12,570; reduction by one-half of the excess over £100,000; rounding up to a whole pound | Yes |
| S13 | Income Tax Act 2007, s 10, https://www.legislation.gov.uk/ukpga/2007/3/section/10 | Basic rate limit £37,700; higher rate limit = 2 × PA + the £100,000 figure; s 10(6) cross-refers to s 414(2) and FA 2004 s 192(4) | Yes |
| S14 | Income Tax Act 2007, s 8, https://www.legislation.gov.uk/ukpga/2007/3/section/8 | Dividend ordinary 10.75%, upper 35.75%, additional 39.35%; dividend nil rate 0% | Yes |
| S15 | Finance Act 2026, s 4, https://www.legislation.gov.uk/ukpga/2026/11/section/4 | "Increase in dividend ordinary and upper rates": 8.75% → 10.75%, 33.75% → 35.75%, for 2026-27 and subsequent years | Yes |
| S16 | Income Tax Act 2007, s 414, https://www.legislation.gov.uk/ukpga/2007/3/section/414 | Gift aid: basic rate limit **and** higher rate limit increased by the grossed-up amount of the gift | Yes |
| S17 | Finance Act 2004, s 192, https://www.legislation.gov.uk/ukpga/2004/12/section/192 | Relief at source; s 192(4): basic rate limit and higher rate limit increased by the amount of the contribution | Yes |
| S18 | Social Security Contributions and Benefits Act 1992, s 15, https://www.legislation.gov.uk/ukpga/1992/4/section/15 | Class 4: main percentage 6%, additional 2%; £12,570 and £50,270 limits | Yes |
| S19 | The Social Security (Contributions) (Rates, Limits and Thresholds Amendments, National Insurance Funds Payments and Extension of Veteran's Relief) Regulations 2026, reg 3, https://www.legislation.gov.uk/uksi/2026/231/regulation/3 | Amends SSCBA 1992 s 11(4) to £7,105 and s 11(6) to £3.65 from 6 April 2026 | Yes |
| S20 | Income Tax Act 2007, s 12, https://www.legislation.gov.uk/ukpga/2007/3/section/12 | Starting rate for savings; starting rate limit for savings £5,000; applies to savings income that would otherwise be basic rate | Yes |
| S21 | Income Tax Act 2007, s 12A, https://www.legislation.gov.uk/ukpga/2007/3/section/12A | Savings nil rate applies to savings income above the starting rate limit, up to the savings allowance | Yes |
| S22 | Income Tax Act 2007, s 12B, https://www.legislation.gov.uk/ukpga/2007/3/section/12B | PSA: nil if any additional-rate income; £500 if any higher-rate income; £1,000 otherwise | Yes |
| S23 | Income Tax Act 2007, s 16, https://www.legislation.gov.uk/ukpga/2007/3/section/16 | Savings and dividend income treated as the highest part of total income; dividends higher than savings | Yes |
| S24 | Income Tax (Trading and Other Income) Act 2005, ss 783A and 783AI, https://www.legislation.gov.uk/ukpga/2005/5/section/783A | Trading allowance chapter; partial relief = receipts less the trading allowance | Yes (mechanism) |
| S25 | SQE1 FLK1 Assessment Specification (from 1 September 2026), https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-flk1-(from-1-september-2026).pdf | The Business Law and Practice "Taxation" list and the taxation-calculation guidance | **No — see §1.1** |

### 1.1 Access notes

- **legislation.gov.uk returns HTTP 202 to plain curl** (AWS WAF challenge). I read each provision
  through `https://r.jina.ai/https://www.legislation.gov.uk/...` and checked the returned title
  against the expected Act: every page came back titled *Income Tax Act 2007 (c. 3)*, *Finance Act
  2026 (c. 11)*, *Finance Act 2004 (c. 12)*, *Social Security Contributions and Benefits Act 1992
  (c. 4)* or *The Social Security (Contributions) … Regulations 2026*, as applicable. The `data.xht`
  snippet view returns the operative text without the page chrome.
- **The SRA PDFs would not download.** The FLK1 specification URL above returns a 404 on the
  guessed path, and the specification landing page returned an empty shell to both fetch and curl.
  The specification text quoted in §2.1 is the text of the SRA document as surfaced by the search
  index, cross-checked against the two quotations that appear in it (the "figures provided"
  paragraph and the Business Law and Practice "Taxation" list). The repository's
  `data/taxonomy.json` is consistent with it. **Re-open the PDF before build** and record the date
  in this table.
- **gov.uk pages are stable and were read in full.** The two HMRC pages that matter most for the
  figures (S2 and S6) are tax-year publications with explicit "2026 to 2027" columns, so they are
  the primary check for the numbers; the legislation is the check that the numbers are lawful.

### 1.2 Why 2026/27, and why England and Wales

**Tax year.** The current tax year at the date of this document is 2026/27, and the repository's
taxonomy version is `2026.09` ("applicable for assessments from 1 September 2026"). The SRA's law
cut-off is four calendar months before the first assessment in a window. For a January 2027 window
the cut-off is therefore in early September 2026, by which time the 2026/27 rates had been in force
since 6 April 2026. 2026/27 is the right year for the first build.

**Jurisdiction.** AGENTS.md non-negotiable 1 requires English and Welsh law. Income tax is not
uniform across the UK: Scotland has its own band structure (19% starter, 20% basic, 21%
intermediate, 42% higher, 45% advanced, 48% top for 2026/27 — S6, S2), and the Scottish basic rate
is a different number, so a Scottish calculation would need a second engine, not a second constant.
Wales has a separate statutory power to set rates (ITA 2007 s 11B) but for 2026/27 the Welsh table
in S6 is identical to the England & Northern Ireland table, and S2 groups "England, Northern
Ireland and Wales" together. The calculator therefore:

- computes **England and Wales** rates;
- states "England and Wales" in the header, not "UK";
- shows the Scottish bands in a collapsed "why not Scotland?" note (values from S6) so a student
  can see that the choice matters;
- refuses to accept a Scottish taxpayer flag in v1 rather than silently computing the wrong bands.

**One caveat to carry.** Wales is a devolved rate, not an identical statute. The figures coincide
today; the code must treat the Welsh rate as a separate constant that happens to equal the English
one, so a future divergence is a data change and not a logic change. See open question Q4.

---

## 2. Scope

### 2.1 What SQE1 FLK1 actually tests about income tax

The FLK1 specification lists, under Business Law and Practice → Taxation → business Income Tax
(S25):

> chargeable persons/entities (employees, sole traders, partners, shareholders, lenders and
> debenture holders); basis of charge (types of income/main reliefs and exemptions); the charge to
> tax: calculation of income tax in each of England and Wales and collection; the scope of
> anti-avoidance provisions.

Two sentences in the specification's taxation guidance govern the whole design:

> A question may require a candidate to perform a calculation by applying rules, rates, percentages
> and thresholds to identify a correct figure. For questions on taxation, candidates will be
> expected to be aware of the availability of certain reliefs and exemptions and of any conditions
> relevant to their application. However, where candidates are required to apply the monetary value
> of any exemptions and reliefs, particular rates or thresholds, these will be provided.

and, in the version following the 2026 annual review:

> … candidates will be expected to remember certain thresholds and rates of tax and to be aware of
> the availability of certain reliefs and exemptions where these have been part of the UK tax system
> for a considerable period. However, within the UK tax system, many rates and thresholds and some
> exemptions and reliefs are subject to adjustment, introduction or removal by successive Budgets,
> and for those, the figures required to work out an answer to any tax calculation would normally be
> provided.

**The design consequence is the most important sentence in this document.** SQE1 is testing the
*method*: can you put income in the right order, apply the allowance once, slice the bands, and keep
national insurance away from savings and dividends? It is not testing whether you have memorised
this year's basic rate limit. The simulator must therefore:

1. teach the order of operations and make each step visible;
2. carry the rates as **data with provenance**, so a question written against 2026/27 cannot drift;
3. offer a "figures given in the question" mode that hands the student the rates, because that is
   what the exam does — and a "closed book" mode that hides them, because that is what the syllabus
   says may still be expected for long-standing figures.

That distinction is a product decision, not a legal one. See open question Q1.

### 2.2 What the simulator must do

| SQE1 requirement | Simulator feature |
|---|---|
| Chargeable persons: employee, sole trader, partner, shareholder, lender | A taxpayer-type selector; each type reveals only the fields that can apply to it, and the working shows which charge each income type falls under |
| Basis of charge: types of income | Income buckets: trading profit, employment income, partnership profit share, savings interest, dividends, other. Each bucket carries a one-line "charged under" note |
| Trading income computed from profit | A profit-computation sub-panel: accounting profit + disallowable add-backs − capital allowances; plus the trading allowance comparison |
| Main reliefs and exemptions | Personal allowance with taper; trading allowance; dividend allowance; personal savings allowance; starting rate for savings; pension contributions (net pay and relief at source); Gift Aid |
| Calculation of income tax in England and Wales | The full step ledger of §4, with bands and slices |
| Collection | A one-line note on PAYE vs Self Assessment and payments on account; no payroll engine |
| Anti-avoidance | A one-paragraph note with examples (settlements, dividend waiver, Alphabet shares); **not** a calculation feature |
| Income tax vs national insurance | A separate NIC panel that says, in terms, that NIC is not income tax and is charged on different things |
| "Figures provided" | A rate-card drawer that can be pinned open, and a "hide rates" exam mode |

### 2.3 What the simulator deliberately leaves out

**Out of SQE1 scope for FLK1 income tax, or out of this simulator's purpose:**

- Corporation tax computation (a separate topic and a separate simulator; the company's own
  liability is not an income tax question).
- Capital gains tax, VAT, inheritance tax and stamp taxes. They are separate topics; the calculator
  must not silently fold a gain into income.
- Scottish rates and bands as a calculation. Shown for comparison only.
- PAYE mechanics: tax codes, cumulative vs week 1/month 1, RTI, P11D, benefits-in-kind valuation,
  company cars, share schemes, termination payments. Employment income is an input, not a payroll.
- Self Assessment mechanics: filing dates, penalties, payments on account, the 60% payment on
  account cap. One explanatory line only.
- Marriage allowance, blind person's allowance, married couple's allowance, the high income child
  benefit charge, student loan repayments, tax-free childcare, the personal savings allowance's
  interaction with the child benefit charge.
- Loss relief mechanics: carry-forward, carry-back, sideways relief, terminal relief. A loss is an
  input described as "loss relief claimed", not a computed set-off.
- Pension annual allowance, lifetime allowance, tapered annual allowance, carry-forward, and the
  money-purchase annual allowance charge.
- Non-domicile, remittance basis, foreign income and double tax relief.
- Employer NIC (15%), Class 1A/1B, Employment Allowance, apprenticeship levy.
- Trusts, estates, and the taxation of settlements.
- Anti-avoidance beyond a note: GAAR, transfer of assets abroad, disguised investment management
  fees, loans to participators.
- Real tax advice. The calculator teaches a method; it does not advise.

### 2.4 The one-line test for "is this income tax?"

Income tax is charged on **income** of an individual for a **tax year**, after allowances, at rates
that depend on the **band** the income falls into, in the order non-savings → savings → dividends.
National insurance is charged on **earnings or profits** under the Social Security Acts, at its own
thresholds, with no personal allowance and no bands shared with income tax. If a proposed line
changes when you change a dividend, it is not NIC. If it changes when you change salary, it is not
Class 4.

---

## 3. Verified rate table

All figures are for **2026/27** and for **England and Wales**. "Checked" is the date I read the
source. Where a figure is set by statute I cite the provision; where the provision sets a mechanism
and an annual figure is supplied by a tax-year publication, I cite both.

### 3.1 Income tax and allowances

| Parameter | Value | Basis | Source | Checked | Status |
|---|---|---|---|---|---|
| Personal allowance | £12,570 | ITA 2007 s 35(1) | S12, S1, S2 | 2026-12-05 | Verified |
| PA taper threshold (income limit) | £100,000 | ITA 2007 s 35(2) | S12, S2 | 2026-12-05 | Verified |
| PA taper rate | £1 of allowance lost per £2 of ANI above the limit | ITA 2007 s 35(2) | S12 | 2026-12-05 | Verified |
| PA exhausted at | £125,140 of ANI | Arithmetic: 100,000 + 2 × 12,570 | S1, S2 | 2026-12-05 | Verified |
| PA rounding | Rounded **up** to the next whole pound | ITA 2007 s 35(3) | S12 | 2026-12-05 | Verified |
| Basic rate | 20% | ITA 2007 s 10(2) | S13, S2 | 2026-12-05 | Verified |
| Basic rate limit (taxable income) | £37,700 | ITA 2007 s 10(5) | S13, S2 | 2026-12-05 | Verified |
| Higher rate | 40% | ITA 2007 s 10(3) | S13, S2 | 2026-12-05 | Verified |
| Higher rate limit (taxable income) | £125,140 | ITA 2007 s 10(5A): 2 × PA + £100,000 | S13, S1, S2 | 2026-12-05 | Verified |
| Additional rate | 45% | ITA 2007 s 10(3A) | S13, S2 | 2026-12-05 | Verified |
| Dividend nil rate | 0% | ITA 2007 s 8(A1) | S14 | 2026-12-05 | Verified |
| Dividend allowance | £500 | HMRC rates publication | S2, S3 | 2026-12-05 | Verified |
| Dividend ordinary rate | **10.75%** (was 8.75%) | ITA 2007 s 8(1), as amended by FA 2026 s 4(1)(a) | S14, S15, S3 | 2026-12-05 | Verified |
| Dividend upper rate | **35.75%** (was 33.75%) | ITA 2007 s 8(2), as amended by FA 2026 s 4(1)(b) | S14, S15, S3 | 2026-12-05 | Verified |
| Dividend additional rate | 39.35% **(unchanged)** | ITA 2007 s 8(3) | S14, S3 | 2026-12-05 | Verified |
| Starting rate for savings | 0% on up to £5,000 | ITA 2007 s 12(1), (3) | S20, S4, S2 | 2026-12-05 | Verified |
| Starting rate limit reduced by | £1 for each £1 of non-savings taxable income; nil at £17,570 of other income | As operated: S4; mechanism s 12 | S4, S20 | 2026-12-05 | Verified |
| Personal savings allowance — basic | £1,000 | ITA 2007 s 12B(4) | S22, S4 | 2026-12-05 | Verified |
| Personal savings allowance — higher | £500 | ITA 2007 s 12B(3) | S22, S4 | 2026-12-05 | Verified |
| Personal savings allowance — additional | £0 | ITA 2007 s 12B(2) | S22, S4 | 2026-12-05 | Verified |
| Trading allowance | £1,000 | ITTOIA 2005 Pt 6A; HMRC guidance | S8, S24 | 2026-12-05 | Verified (figure from guidance; statutory figure not opened line-by-line) |
| Gift Aid gross-up | £1.25 gross per £1 net (20% basic rate) | ITA 2007 s 414(2); HMRC guidance | S16, S11, S9 | 2026-12-05 | Verified |
| Gift Aid / RAS pension band effect | **Basic rate limit and higher rate limit** each increased by the gross amount | ITA 2007 s 414(2); FA 2004 s 192(4) | S16, S17, S13 | 2026-12-05 | Verified |
| Pension relief at source | Provider claims 20%; member claims the rest | FA 2004 s 192; HMRC guidance | S17, S10 | 2026-12-05 | Verified |
| Pension relief cap | 100% of relevant UK earnings | HMRC guidance | S10 | 2026-12-05 | Verified |

### 3.2 National insurance

| Parameter | Value | Basis | Source | Checked | Status |
|---|---|---|---|---|---|
| Class 1 primary threshold (annual) | £12,570 | HMRC employer guidance 2026/27 | S6 | 2026-12-05 | Verified |
| Class 1 upper earnings limit (annual) | £50,270 | HMRC employer guidance 2026/27 | S6 | 2026-12-05 | Verified |
| Class 1 employee main rate (category A) | 8% between PT and UEL | SSCBA 1992; HMRC rates | S7, S6 | 2026-12-05 | Verified |
| Class 1 employee upper rate | 2% above UEL | SSCBA 1992; HMRC rates | S7, S6 | 2026-12-05 | Verified |
| Class 1 employer rate | 15% (not the employee's liability) | HMRC rates | S6, S7 | 2026-12-05 | Verified, excluded from the calculation |
| Class 2 rate | £3.65/week, **voluntary only** below the small profits threshold | SSCBA 1992 s 11(6) as amended by SI 2026/231 reg 3(b) | S19, S5 | 2026-12-05 | Verified |
| Class 2 small profits threshold | £7,105 | SSCBA 1992 s 11(4) as amended by SI 2026/231 reg 3(a) | S19, S5 | 2026-12-05 | Verified |
| Class 2 above the threshold | **Nil payable; treated as paid** | HMRC guidance; SI 2026/231 | S5, S19 | 2026-12-05 | Verified |
| Class 4 lower profits limit | £12,570 | SSCBA 1992 s 15(3)(a) | S18, S5 | 2026-12-05 | Verified |
| Class 4 upper profits limit | £50,270 | SSCBA 1992 s 15(3)(b) | S18, S5 | 2026-12-05 | Verified |
| Class 4 main rate | 6% | SSCBA 1992 s 15(3ZA)(a) | S18, S5 | 2026-12-05 | Verified |
| Class 4 additional rate | 2% | SSCBA 1992 s 15(3ZA)(b) | S18, S5 | 2026-12-05 | Verified |

### 3.3 Derived figures the UI may display

These are arithmetic, not new law. The UI must label them **derived** and show the working.

| Derived figure | Value | Derivation | Status |
|---|---|---|---|
| Top of the basic band on total income (standard PA) | £50,270 | 12,570 + 37,700 | Derived |
| Additional rate threshold on total income (standard PA) | £125,140 | 100,000 + 2 × 12,570 — the same point at which the taper exhausts the PA | Derived |
| Size of the 60% effective band | £25,140 of total income | 125,140 − 100,000 | Derived |
| Effective marginal rate, non-savings, £100,000–£125,140 | 60% | 40% × 1.5 (half the next £1 is lost allowance, also taxed at 40%) | Derived |
| Effective marginal rate, dividends, £100,000–£125,140 | 53.625% | 35.75% × 1.5 | Derived |
| Self-employed combined marginal rate, basic band | 26% | 20% income tax + 6% Class 4 | Derived |
| Employee combined marginal rate, basic band | 28% | 20% + 8% Class 1 | Derived |
| Combined marginal rate, higher band (either) | 42% | 40% + 2% | Derived |

### 3.4 The increase that takes effect in April 2026 — confirmed

The brief asks specifically about the dividend increase. It is confirmed in three places:
S3 (gov.uk, "from 6 April 2026 to 5 April 2027": 10.75 / 35.75 / 39.35), S2 (the 2026/27 column),
and the statute itself: **Finance Act 2026, s 4**, headed *"Increase in dividend ordinary and upper
rates"*, substitutes "10.75%" and "35.75%" and provides that the amendments have effect "for the tax
year 2026-27 and subsequent tax years" (S15).

Two details that catch people out, and which the calculator must state:

1. **The additional rate did not rise.** FA 2026 s 4 amends only s 8(1) and s 8(2). The dividend
   additional rate remains **39.35%** (S14, S3). A student who adds 2 points across the board and
   writes 41.35% is wrong.
2. **The rates are not the bands.** The dividend rates apply to the slice of dividend income that
   falls in each band; the bands themselves are unchanged at £37,700 and £125,140.

### 3.5 2025/26 comparator (for the "what changed" panel, not wired into v1)

| Parameter | 2025/26 | 2026/27 | Source |
|---|---|---|---|
| Personal allowance | £12,570 | £12,570 | S2 |
| Basic rate limit | £37,700 | £37,700 | S2 |
| Higher rate limit | £125,140 | £125,140 | S2 |
| Dividend ordinary rate | 8.75% | 10.75% | S2, S15 |
| Dividend upper rate | 33.75% | 35.75% | S2, S15 |
| Dividend additional rate | 39.35% | 39.35% | S2 |
| Dividend allowance | £500 | £500 | S2 |
| Class 2 small profits threshold | £6,845 | £7,105 | S5 |
| Class 2 weekly rate | £3.50 | £3.65 | S5 |
| Class 4 main / upper | 6% / 2% | 6% / 2% | S5 |

**Status of the 2025/26 column:** the income tax and dividend figures are verified from S2, and the
Class 2/4 figures from S5. The **2025/26 Class 1** figures were not separately opened; I read the
2026/27 employer guidance (S6) only. Because the primary thresholds and rates are unchanged, they
would be the same, but "would be" is not "verified". The year selector is therefore **2026/27 only**
in v1, and the 2025/26 column is a read-only comparison card.

### 3.6 What is not verified, and how the UI must handle it

Nothing in §3.1–3.2 is unverified. Four items are partial or out of reach:

| Item | Status | UI treatment |
|---|---|---|
| Trading allowance £1,000 | Figure from HMRC guidance (S8, last updated 2019); the statutory mechanism is at ITTOIA 2005 ss 783A/783AI (S24) but I did not open the subsection that states £1,000 | Show the figure with a "guidance" source chip and the note "statutory figure to be confirmed at build". It is a whole-pound constant, stable since 6 April 2017, and used only where the student elects it |
| 2025/26 Class 1 | Not opened | Not selectable |
| SRA FLK1 specification PDF | Not opened | Scope is taken from the quoted text and the repository taxonomy. Re-open before build |
| Welsh rates | Coincide with England for 2026/27 (S6) but are a devolved rate | Header says "England and Wales". A separate `welshRates` constant exists and is asserted equal at build time, so divergence fails loudly |

**The rule for a future year.** If a 2027/28 figure is not confirmed when the config is written, the
constant is `null` with `status: 'unverified'`. The engine must **block** the step that needs it and
render `—` plus an amber "unverified" chip. It must never fall back to the previous year's number,
and it must never print a number the config does not contain. That is what "rather than printing a
number you are unsure of" means in code.

---

## 4. Calculation order

This is the sequence the engine implements and the sequence the student sees. Each step names its
authority. "Trap" marks the point where the common exam error happens.

### Step 0 — Fix the year and the jurisdiction

State the tax year and "England and Wales" before any number. Reject a Scottish or Welsh taxpayer
flag in v1 (Wales is computed on the England and Wales table, with a note).

### Step 1 — Identify the chargeable person and the income type

| Person | Charged on | Under | NIC class |
|---|---|---|---|
| Employee | Employment income | ITEPA 2003 | Class 1 |
| Sole trader | Trading profit | ITTOIA 2005 Pt 2 Ch 2 | Class 2 (nil) and Class 4 |
| Partner | Profit share | ITTOIA 2005 Pt 2 Ch 2 | Class 4 (and Class 2 nil) |
| Shareholder | Dividends | ITTOIA 2005 Pt 4 Ch 3 | None |
| Lender / debenture holder | Savings interest | ITTOIA 2005 Pt 4 Ch 2 | None |

**Trap.** Classifying a dividend as earnings, or charging NIC on it. Dividends are not earnings for
NIC. A shareholder-director's salary is; the dividend is not.

### Step 2 — Compute the trading profit (sole trader and partner only)

```
accounting profit before tax
  + disallowable add-backs (depreciation, client entertaining, private use, capital spend)
  − capital allowances (e.g. AIA)
  = trading profit
```

Then the trading allowance election:

```
if gross trading income ≤ £1,000:  profit = 0            (full relief)
else:                              profit = min(gross − expenses, gross − £1,000)
```

The allowance replaces expenses; it is never deducted as well as expenses, it cannot create a loss,
and it is **not available on partnership income** or on income from an employer or a connected
company (S8). The trading allowance is a trading income relief, so it does not apply to a partner's
profit share.

**Trap.** Deducting both the allowance and the expenses. Deducting the allowance against a
partnership share. Claiming the allowance when actual expenses are larger (the exam may ask which
produces the lower taxable profit — the answer is the lower of the two methods, not the allowance
by default).

### Step 3 — Total income

```
total income = trading profit
             + employment income (gross pay + taxable benefits − net-pay pension)
             + partnership profit share
             + savings interest
             + dividends
             + other taxable income
```

Use gross employment income, not net pay. Employer pension contributions are not the employee's
income and are not relievable. ISA interest is not taxable and is excluded.

**Trap.** Entering take-home pay. Adding the employer's pension contribution to income. Including
an ISA.

### Step 4 — Reliefs that reduce total income → net income

```
net income = total income − reliefs
```

Reliefs here are the ones that genuinely reduce income: gross pension contributions paid **gross**
(e.g. to an overseas scheme), and trading losses claimed.

**Trap — the big one.** Gift Aid and **relief-at-source** pension contributions are *not* deducted
here. They extend the basic and higher rate limits (s 414(2); FA 2004 s 192(4)) and, separately,
reduce adjusted net income for the taper. Deducting them from total income **and** extending the
bands is double relief and understates the tax.

### Step 5 — Adjusted net income (for the taper only)

```
ANI = net income − gross Gift Aid − gross relief-at-source pension
gross = net × 1.25          (basic rate 20%)
```

(S9; the gross-up follows from s 414(2) and FA 2004 s 192.)

**Trap.** Applying the taper to total income. Forgetting that a £1,000 Gift Aid donation reduces ANI
by £1,250, not £1,000.

### Step 6 — Personal allowance

```
reduction = max(0, (ANI − 100,000) / 2)
PA        = max(0, 12,570 − reduction)
PA        = rounded UP to the next whole pound
```

| ANI | PA |
|---|---|
| £100,000 or less | £12,570 |
| £110,000 | £7,570 |
| £120,000 | £2,570 |
| £125,140 or more | £0 |

**Trap.** Tapering from £100,000 of *taxable* income. Forgetting the round-up: at ANI £100,001 the
reduction is 50p, and s 35(3) rounds £12,569.50 **up** to £12,570, so the first £1 over the limit
costs nothing. At ANI £100,003 the allowance is £12,569.

### Step 7 — Taxable income

```
taxable income = total income − PA
```

Not ANI. Not net income less Gift Aid. The PA is the only deduction from total income at this point.

**Trap.** Using ANI as the tax base. That double-counts the Gift Aid and pension reliefs.

### Step 8 — Extend the bands

```
basicRateLimit  = 37,700  + gross Gift Aid + gross RAS pension
higherRateLimit = 125,140 + gross Gift Aid + gross RAS pension
```

Both limits move by the same amount (s 414(2); FA 2004 s 192(4)). Net-pay pension contributions do
**not** extend the bands, because they were already deducted from employment income in Step 3.

**Trap.** Extending only the basic limit, so the additional rate starts at £125,140 while the basic
band is wider — the band structure becomes internally inconsistent. Extending by the net donation.

### Step 9 — Allocate taxable income to bands, in order

Order (s 16(3)–(5)): **non-savings first, then savings, then dividends.** Dividends are the top
slice. Within savings:

1. **Starting rate for savings** — up to £5,000 at 0%, but only so far as the savings would
   otherwise be charged at the basic rate (s 12(1)), and in practice reduced £1 for each £1 of
   non-savings taxable income (S4). It is nil once non-savings taxable income reaches £5,000.
2. **Personal savings allowance** — £1,000 / £500 / £0, depending on whether any of the individual's
   income is higher-rate or additional-rate income (s 12B(2)–(4)). Available in addition to the
   starting rate.
3. **The balance** at 20 / 40 / 45% according to the band.

Within dividends:

1. **Dividend nil rate** on the first £500 of dividend income (s 8(A1); s 13A).
2. **The balance** at 10.75 / 35.75 / 39.35% according to the band.

**Both nil-rate slices consume band space.** The £500 dividend allowance and the £500 PSA are rates
of 0%, not deductions from income. A £500 dividend therefore still uses £500 of the basic band; in
the Scenario B working, £4,770 of dividend is taxed at 10.75% after the nil slice.

**Trap.** Treating the dividend allowance or the PSA as a deduction from total income (that changes
both the taxable income and the band allocation). Applying the PSA before the starting rate.
Applying the dividend rates to the whole dividend instead of the slice in each band.

### Step 10 — Tax by slice

```
for each slice:  tax = slice × rate, rounded half-up to the nearest penny
income tax      = sum of slice taxes
```

**Trap — the classic.** Applying the higher rate to everything above the personal allowance:

| Method | Result |
|---|---|
| Wrong: 40% × £47,430 | £18,972.00 |
| Right: 20% × £37,700 + 40% × £9,730 | **£11,432.00** |
| Overstatement | £7,540.00 — exactly the tax on the basic band |

The £7,540 is not a coincidence: it is 20% of £37,700, the tax the wrong method loses by charging
the basic band at 40% instead of 20%.

### Step 11 — National insurance (separate from income tax)

```
Class 1 (employee, category A):
  8% × (min(earnings, 50,270) − 12,570), floored at 0
+ 2% × max(0, earnings − 50,270)

Class 4 (self-employed):
  6% × (min(trading profit, 50,270) − 12,570), floored at 0
+ 2% × max(0, trading profit − 50,270)

Class 2:
  £0 where trading profit ≥ £7,105 (treated as paid)
  voluntary £3.65/week only below the threshold — not part of the liability
```

NIC is charged on **earnings or profits**, not on taxable income, and not on savings or dividends.
The employee's Class 1 and the self-employed Class 4 are alternatives, not cumulative, for the same
income: an employee with a side trade pays Class 1 on the salary and Class 4 on the trade.

**Trap.** Charging Class 4 on profits after deducting the PA (it has its own £12,570 lower profits
limit, which happens to equal the PA this year). Charging NIC on dividends or savings. Charging
Class 2 (nil for most self-employed people since 6 April 2024). Using the employer's 15% for the
employee. Charging both Class 1 and Class 4 on the same earnings.

### Step 12 — Total and rates

```
total         = income tax + NIC
effective rate = total / total income
marginal rate  = the rate on the next £1 of the income type being varied
```

Report income tax, NIC and the total **separately**, always. A single "you pay £X" figure teaches the
wrong thing.

### 4.1 Common errors, with the number they produce

| # | Error | Scenario | Wrong answer | Right answer | Difference |
|---|---|---|---|---|---|
| E1 | Higher rate on all income above the PA | A | £18,972.00 | £11,432.00 | +£7,540.00 |
| E2 | Dividend upper rate on all dividends | B | £20,786.00 | £19,414.76 | +£1,371.24 |
| E3 | Forgets the dividend allowance | B | £19,468.51 | £19,414.76 | +£53.75 |
| E4 | Forgets the PA taper | C | £31,432.00 | £33,432.00 | −£2,000.00 |
| E5 | Class 4 charged on taxable income, not profits | A | £2,091.60 | £2,456.60 | −£365.00 |
| E6 | NIC at a flat 8% on all income above the PA (no upper limit, dividends included) | B | £5,794.40 | £2,594.40 | +£3,200.00 |
| E7 | Gift Aid deducted from income as well as band-extended | B + £1,000 gift | Relief given twice (up to £500 extra at 40%) | £312.51 relief | over-relief |
| E8 | Ignores the starting rate for savings | A variant: £15,000 profit + £3,000 savings | £400.00 | £86.00 | +£314.00 |

E3 is exactly the £500 allowance at 10.75% (the slice it would have occupied in the basic band), which
is why the error looks small on a large dividend and large on a small one. E4 is an understatement:
forgetting the taper gives the taxpayer *more* allowance, so the tax is too low by 40% of the £5,000
of lost allowance. E7 is deliberately left qualitative: the benefit of a band extension depends on
which two rates the extended slice moves between (here 35.75% to 10.75% on dividends, so £312.51 on
a £1,250 gross gift), so a single "20% of the gift" figure would be wrong.

---

## 5. Data model

Money is integer pence. Rates are integer basis points (1 bp = 0.01%), so 10.75% is `1075` and
39.35% is `3935` — every rate in this document is exactly representable, and no floating point ever
touches a rate or an amount.

### 5.1 Primitives and provenance

```ts
/** Integer pence. £3,000.00 is 300000. */
export type Pence = number;
/** Integer basis points. 1075 = 10.75%. */
export type BasisPoints = number;
/** YYYY-MM-DD. */
export type ISODate = string;
/** ISO 8601 UTC, e.g. 2026-12-05T11:00:00.000Z. */
export type ISODateTime = string;

export type TaxYearId = '2026/27';
export type Jurisdiction = 'england-and-wales';

export type SourceKind =
  | 'statute'
  | 'statutory-instrument'
  | 'hmrc-guidance'
  | 'hmrc-publication'
  | 'sra-specification';

export interface SourceRef {
  id: string;                 // 'S12'
  label: string;              // 'Income Tax Act 2007, s 35'
  url: string;
  kind: SourceKind;
  provision?: string;         // 's 35(2)'
  checkedOn: ISODate;
  status: 'verified' | 'unverified';
  note?: string;              // why unverified, or what was not read
}

/** Every rate or threshold the engine may display. */
export type RateKey =
  | 'personalAllowance'
  | 'paTaperThreshold'
  | 'basicRateLimit'
  | 'higherRateLimit'
  | 'basicRate'
  | 'higherRate'
  | 'additionalRate'
  | 'dividendNilRate'
  | 'dividendAllowance'
  | 'dividendOrdinaryRate'
  | 'dividendUpperRate'
  | 'dividendAdditionalRate'
  | 'savingsStartingRate'
  | 'savingsStartingRateLimit'
  | 'psaBasic'
  | 'psaHigher'
  | 'psaAdditional'
  | 'tradingAllowance'
  | 'class1PrimaryThreshold'
  | 'class1UpperEarningsLimit'
  | 'class1MainRate'
  | 'class1UpperRate'
  | 'class2SmallProfitsThreshold'
  | 'class2WeeklyRate'
  | 'class4LowerProfitsLimit'
  | 'class4UpperProfitsLimit'
  | 'class4MainRate'
  | 'class4UpperRate';

export interface RateConstant {
  key: RateKey;
  /** null means "not confirmed": the engine must block, never substitute. */
  value: Pence | BasisPoints | null;
  unit: 'pence' | 'basis-points';
  sourceIds: string[];        // at least one, or the UI refuses to render it
  status: 'verified' | 'unverified' | 'superseded';
  derived?: { formula: string; from: RateKey[] };
  note?: string;
}
```

### 5.2 Tax year configuration

```ts
export interface TaxYearConfig {
  id: TaxYearId;
  label: string;                       // '2026/27'
  jurisdiction: Jurisdiction;
  effectiveFrom: ISODate;              // '2026-04-06'
  effectiveTo: ISODate;                // '2027-04-05'
  constants: Record<RateKey, RateConstant>;
  sources: Record<string, SourceRef>;
  verifiedAt: ISODate;                 // '2026-12-05'
  methodVersion: string;               // 'it-2026.27.1'
  /** Asserted equal at build time; a future divergence must fail loudly. */
  welshRatesEqual: true;
}
```

### 5.3 Inputs

```ts
export type TaxpayerKind =
  | 'sole-trader'
  | 'partner'
  | 'employee'
  | 'shareholder-director'
  | 'mixed';

export interface IncomeInputs {
  taxYear: TaxYearId;
  taxpayer: TaxpayerProfile;
  trade?: TradeInputs;
  employment?: EmploymentInputs;
  partnership?: PartnershipInputs;
  savingsInterest?: Pence;
  dividends?: Pence;
  otherIncome?: Pence;
  pension?: PensionInputs;
  giftAid?: GiftAidInputs;
  losses?: Pence;                      // trading losses relieved against total income
}

export interface TaxpayerProfile {
  kind: TaxpayerKind;
  /** v1 refuses anything but England and Wales. */
  jurisdiction: Jurisdiction;
  /** Display only; not used in the calculation in v1. */
  ageAtEndOfYear?: number;
}

export interface TradeInputs {
  /** Either enter turnover + expenses, or a single accounting profit. */
  grossTurnover?: Pence;
  allowableExpenses?: Pence;
  accountingProfit?: Pence;
  /** Added back to accounting profit before capital allowances. */
  addBacks?: Array<{ label: string; amount: Pence }>;
  capitalAllowances?: Pence;
  /** 'auto' compares both methods and uses the lower taxable profit. */
  tradingAllowanceElection?: 'none' | 'claim' | 'auto';
}

export interface EmploymentInputs {
  grossSalary: Pence;
  taxableBenefits?: Pence;
  /** Deducted before tax; reduces taxable employment income. */
  netPayPensionContribution?: Pence;
  /** Not taxable, not relievable. Present so the UI can explain why it is ignored. */
  employerPensionContribution?: Pence;
  /** For the "tax still due" line only. */
  payeDeducted?: Pence;
}

export interface PartnershipInputs {
  /** The partner's share of the partnership's trading profit. */
  profitShare: Pence;
  /** Trading allowance is not available on partnership income. Always false. */
  tradingAllowanceAvailable: false;
}

export interface PensionInputs {
  /** What the individual actually paid, net of basic-rate relief. */
  reliefAtSourceNet?: Pence;
  /** Paid gross (no relief at source). Reduces total income at Step 4. */
  grossContributionNoRelief?: Pence;
}

export interface GiftAidInputs {
  /** What the individual actually paid. Gross = net × 1.25. */
  netDonation?: Pence;
}
```

### 5.4 The computed intermediate stage

```ts
export interface ComputedIncome {
  // Step 2
  tradingProfit: Pence;
  tradingAllowanceUsed: Pence;
  tradingMethod: 'expenses' | 'allowance' | 'full-relief';

  // Step 3
  employmentTaxable: Pence;
  partnershipProfit: Pence;
  savingsInterest: Pence;
  dividends: Pence;
  otherIncome: Pence;
  totalIncome: Pence;

  // Steps 4–8
  reliefs: Pence;
  netIncome: Pence;
  grossGiftAid: Pence;
  grossReliefAtSourcePension: Pence;
  adjustedNetIncome: Pence;
  personalAllowanceBeforeTaper: Pence;
  personalAllowanceWithdrawn: Pence;
  personalAllowance: Pence;
  basicRateLimit: Pence;
  higherRateLimit: Pence;
  taxableIncome: Pence;

  // Savings and dividend allowances as actually used
  startingRateAvailable: Pence;
  startingRateUsed: Pence;
  personalSavingsAllowance: Pence;
  personalSavingsAllowanceUsed: Pence;
  dividendAllowanceUsed: Pence;
}
```

### 5.5 The output ledger

Every line is generated from the values actually used. `formula` is not prose: it is rendered from
the same numbers that produced `amount`, so it cannot drift from the arithmetic.

```ts
export type LedgerStage =
  | 'identify'
  | 'trading-profit'
  | 'total-income'
  | 'reliefs'
  | 'adjusted-net-income'
  | 'personal-allowance'
  | 'taxable-income'
  | 'band-allocation'
  | 'income-tax'
  | 'national-insurance'
  | 'total';

export type LedgerKind =
  | 'input'
  | 'addition'
  | 'deduction'
  | 'subtotal'
  | 'allocation'
  | 'tax'
  | 'note';

export interface LedgerLine {
  id: string;
  stage: LedgerStage;
  step: number;                 // 1..12, matching §4
  label: string;                // 'Higher rate on non-savings income'
  explanation?: string;         // one sentence, plain text
  formula: string;              // '£47,430 − £37,700 = £9,730 × 40% = £3,892.00'
  amount: Pence;                // signed; negative for deductions
  runningTotal: Pence;
  kind: LedgerKind;
  base?: Pence;                 // the slice the rate applies to
  rateBp?: BasisPoints;
  band?: 'personal-allowance' | 'basic' | 'higher' | 'additional' | 'nil';
  incomeType?: 'non-savings' | 'savings' | 'dividend';
  sourceIds: string[];          // empty is allowed only for pure arithmetic
  derivedFigure?: boolean;
  warnings?: string[];
}

export interface BandSlice {
  band: 'basic' | 'higher' | 'additional';
  incomeType: 'non-savings' | 'savings' | 'dividend';
  from: Pence;
  to: Pence;
  amount: Pence;
  rateBp: BasisPoints;
  tax: Pence;
  /** The part of `amount` taxed at 0% by an allowance. */
  nilRateAmount?: Pence;
}

export interface MarginalRate {
  rateBp: BasisPoints;
  /** 'higher rate' | 'PA taper (60%)' | 'Class 4 main rate' … */
  reason: string;
  nextPoundBand: 'basic' | 'higher' | 'additional' | 'taper';
  incomeType: 'non-savings' | 'savings' | 'dividend';
  includesNic: boolean;
}
```

### 5.6 Warnings, provenance and the whole calculation

```ts
export type WarningCode =
  | 'unverified-rate'
  | 'taper-applied'
  | 'psa-reduced'
  | 'starting-rate-unavailable'
  | 'trading-allowance-better'
  | 'trading-allowance-not-available'
  | 'dividend-allowance-uses-band'
  | 'nic-not-charged-on-savings-or-dividends'
  | 'band-extended-by-relief'
  | 'input-inconsistent'
  | 'loss-exceeds-income';

export interface CalcWarning {
  code: WarningCode;
  severity: 'blocking' | 'caution' | 'info';
  message: string;              // plain text, no markdown
  lineIds?: string[];
  sourceIds?: string[];
}

export interface ProvenanceRow {
  key: RateKey;
  label: string;                // 'Dividend upper rate'
  displayValue: string;         // '35.75%'
  sourceIds: string[];
  checkedOn: ISODate;
  status: RateConstant['status'];
  derived?: boolean;
}

export interface TaxCalculation {
  taxYear: TaxYearId;
  jurisdiction: Jurisdiction;
  methodVersion: string;
  computedAt: ISODateTime;
  inputs: IncomeInputs;
  computed: ComputedIncome;
  ledger: LedgerLine[];
  slices: BandSlice[];
  incomeTax: Pence;
  nic: {
    class1: Pence;
    class2: Pence;              // always 0 above the SPT; shown for teaching
    class4: Pence;
    total: Pence;
  };
  total: Pence;
  effectiveRateBp: BasisPoints;
  marginal: MarginalRate;
  warnings: CalcWarning[];
  provenance: ProvenanceRow[];
  /** True only if every constant used is verified. */
  fullyVerified: boolean;
}
```

### 5.7 Scenarios

```ts
export interface SimulatorScenario {
  id: string;
  title: string;
  lawAsOf: ISODate;
  taxYear: TaxYearId;
  facts: string;
  inputs: IncomeInputs;
  expected: {
    totalIncome: Pence;
    personalAllowance: Pence;
    taxableIncome: Pence;
    incomeTax: Pence;
    class1: Pence;
    class4: Pence;
    total: Pence;
  };
  /** Fact → field → why. Drives the mapping panel. */
  mapping: Array<{ fact: string; field: string; treatment: string }>;
  /** Optional SQE1-style question. Not a bank question; never rendered as verified. */
  question?: {
    stem: string;
    options: Array<{ key: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }>;
    answer: 'A' | 'B' | 'C' | 'D' | 'E';
    reasoning: string;
    whyWrong: Record<string, string>;
  };
}
```

### 5.8 Money and rounding rules

- All money is integer pence. `Pence` appears nowhere as a float.
- Rate × slice is computed as `Math.round((slicePence * rateBp) / 10000)` with half-up rounding,
  implemented with integer arithmetic (`Math.round` on a non-negative value is half-up to +∞,
  which is what we want for tax).
- Each **tax slice** is rounded to the penny, then slices are summed. HMRC computes on the
  aggregate and can differ by a penny; the UI says so in a footnote.
- The PA is rounded **up** to a whole pound before it is used, per s 35(3).
- Gross-ups use exact integer arithmetic: `gross = net * 5 / 4`, asserted integral at the input
  boundary, or rounded half-up and flagged.

---

## 6. UI specification

The page replaces the placeholder `src/simulators/IncomeTaxSim.tsx` and sits inside the existing
`Simulators` shell (`src/screens/Simulators.tsx`), so it inherits the `.sim-tabs` chrome. It should
reuse the app's tokens (`--surface`, `--ink`, `--line`, `--primary`, `--serif`) rather than invent a
palette, and own a single `income-tax.css` beside it, as the client account simulator does.

### 6.1 Page structure

```
┌ header ─────────────────────────────────────────────────────────────┐
│ Income tax and national insurance         [2026/27] [E&W] [verified]│
│ Every step, every rate, every source.    Rates checked 5 Dec 2026 → │
└─────────────────────────────────────────────────────────────────────┘
┌ inputs (380px, sticky on ≥1024px) ─┐ ┌ working (fluid) ─────────────┐
│ Who is taxed                       │ │ summary strip                │
│ Trading profit                     │ │ step table (grouped)         │
│ Employment                         │ │ band bar                     │
│ Partnership                        │ │ marginal explainer           │
│ Savings and dividends              │ │ NIC panel                    │
│ Reliefs (pension, Gift Aid)        │ │ warnings                     │
│ [Load a scenario ▾]  [Reset]       │ │ provenance drawer            │
└────────────────────────────────────┘ └──────────────────────────────┘
```

On a phone: single column, inputs first, the summary strip sticky at the bottom, the step table
horizontally scrollable inside its own box (never the page).

### 6.2 Inputs

Grouped in calculation order, because the order is the lesson. Each group is a `<fieldset>` with a
`<legend>`; each field is a `<label>` + input + a "why this field" disclosure.

| Group | Field | Control | Rule shown next to it |
|---|---|---|---|
| Who is taxed | Taxpayer type | Segmented: Sole trader / Partner / Employee / Shareholder-director / Mixed | "This decides which charges apply and whether NIC is Class 1 or Class 4." |
| Trading profit | Turnover | £ | "Gross trading income before expenses." |
| | Allowable expenses | £ | "Wholly and exclusively for the trade." |
| | Add-backs | Repeatable label + £ | "Depreciation, client entertaining, private use, capital spend." |
| | Capital allowances | £ | "Replaces depreciation." |
| | Trading allowance | Radio: Use expenses / Claim £1,000 / Decide for me | "Replaces expenses; never both; not on partnership income." |
| Employment | Gross salary | £ | "Before tax and NIC, after net-pay pension." |
| | Taxable benefits | £ | "Cash equivalent of benefits." |
| | Net-pay pension | £ | "Taken from pay before tax; does not extend the bands." |
| | Employer pension | £ | "Not your income and not relievable — included to show why." |
| Partnership | Profit share | £ | "Your share of the partnership's trading profit. No trading allowance." |
| Savings | Savings interest | £ | "Non-ISA interest. Taxed after non-savings income." |
| Dividends | Dividends | £ | "Taxed last, at dividend rates, above the £500 allowance." |
| Other | Other taxable income | £ | "Rent, annuities, etc." |
| Reliefs | Gift Aid (net paid) | £ | "Grossed up ×1.25; extends both bands; reduces ANI." |
| | Pension (relief at source, net paid) | £ | "Grossed up ×1.25; extends both bands; reduces ANI." |
| | Pension paid gross | £ | "Reduces total income." |
| | Losses relieved | £ | "Reduces total income." |

Input behaviour:

- £ prefix inside the field; thousands separators on blur; pence accepted but not required.
- Negative values are rejected with a plain message ("Enter a positive amount, or use the losses
  field").
- The trading allowance radio shows a live comparison: "Expenses £X → profit £Y; allowance → profit
  £Z. The lower taxable profit is …". Choosing the worse method is allowed but warns.
- Changing any field recalculates immediately; there is no "calculate" button to hide the working.

### 6.3 The step table

The centrepiece. A real `<table>` with `<caption>Income tax calculation, step by step</caption>`.

Columns: **Step and label** | **Working** | **Amount** | **Running total** | **Source**.

- Rows are grouped by `stage`, with a subtotal row per group (Total income, Net income, Taxable
  income, Income tax, NIC, Total).
- The "Working" column shows the formula string from the ledger, with the actual numbers. Clicking a
  row expands it from the one-line formula to a three-line expansion:
  `£47,430 − £37,700 = £9,730` / `× 40%` / `= £3,892.00`.
- The source column shows a chip: `ITA 2007 s 10(3)` linking to that source's URL (S13 for s 10(3)).
  Pure arithmetic rows show `derived` with no link, and the chip is visually quieter.
- Negative amounts are shown in parentheses and with a minus, never colour alone.
- The running total column is the value after that line, and it is monotonic in the direction of the
  stage (rising through income, falling through deductions, rising through tax).
- A "trace" toggle highlights, for the selected row, the input fields that produced it.

**The rounded-penny footnote** sits directly under the table: "Each slice is rounded to the nearest
penny and then added. HMRC calculates on the whole liability and may differ by 1p."

### 6.4 The band bar

A horizontal bar whose width is the taxable income, divided into:

```
[ PA £12,570 ][ basic £37,700 ][ higher £87,440 ][ additional … ]
```

- The PA block sits to the left of the bar, greyed, labelled "not taxed".
- Each band segment carries its rate (`20%`, `40%`, `45%`) and the amount of income in it.
- Inside the segments, thin stacked strips show the income-type split: non-savings (solid), savings
  (diagonal hatch), dividends (dots). Patterns, not only colour.
- Hover/focus a segment → tooltip: "£9,730 taxed at 40% = £3,892.00". On a phone, tap to pin the
  tooltip inside the bar's box.
- If a band has been extended by Gift Aid or a pension contribution, the extra slice is drawn with a
  dashed end and labelled "extended by £1,000 relief".
- A visually-hidden table mirrors the bar for screen readers.

### 6.5 The marginal-rate explainer

Two parts.

**(a) A step chart** of marginal rate against total income, 0–£150,000, drawn in inline SVG.

| Total income | Non-savings / savings | Dividends |
|---|---|---|
| 0 – £12,570 | 0% | 0% |
| £12,570 – £50,270 | 20% | 10.75% |
| £50,270 – £100,000 | 40% | 35.75% |
| £100,000 – £125,140 | **60%** (40% + taper) | **53.625%** (35.75% + taper) |
| above £125,140 | 45% | 39.35% |

- The 60% plateau is the visual hook: a shaded block from £100,000 to £125,140 labelled "the tax
  trap: 60p of every extra £1".
- The user's current income is a vertical marker. Clicking the chart sets the income input to that
  point, so the student can walk up the chart and watch the working change.
- Every percentage in the chart is **derived**; the caption says so and shows the arithmetic for the
  60%: "£1 more income → 50p more taxable income from the lost allowance, taxed at 40% on top of the
  40% on the £1 itself."

**(b) A sentence**: "Your next £1 of trading profit is taxed at 42p: 40% income tax and 2% Class 4."
And a second: "Your next £1 of dividend is taxed at 35.75p, and no NIC."

The NIC overlay table (clearly labelled derived):

| Income type | Basic band | Higher band | Taper zone | Additional |
|---|---|---|---|---|
| Employment (Class 1) | 28% | 42% | 62% | 47% |
| Self-employment (Class 4) | 26% | 42% | 62% | 47% |
| Dividends | 18.75% | 37.75% | 55.625% | 41.35% |
| Savings | 20% (or 0% within PSA) | 40% (or 0% within PSA) | 60% | 45% |

The dividend row assumes the individual also has earnings attracting the Class 1 rate for that band
(8% in the basic band, 2% above the upper earnings limit). The caption must say so, or the row is
misleading. If that caveat cannot be shown without clutter, drop the dividend row and keep the three
earnings rows.

### 6.6 The NIC panel

A separate card, visually distinct, headed "National insurance is not income tax". Three lines:

1. **Class 1 (employee)** — 8% on £12,570–£50,270, 2% above; on earnings only.
2. **Class 4 (self-employed)** — 6% on £12,570–£50,270, 2% above; on trading profits only.
3. **Class 2** — £0 because profits are at or above £7,105, so contributions are treated as paid.
   "Voluntary £3.65 a week applies only below £7,105."

Each line shows its own arithmetic, and the panel says in terms that savings and dividends attract
no NIC. If the taxpayer has both employment and a trade, both Class 1 and Class 4 appear, with a
note that they are charged on different income and are not alternatives.

### 6.7 Warnings and the verified state

A warnings strip sits above the total, in this order of severity:

- **Blocking (red, calculation stops):** a required constant is `null` or `unverified`. The affected
  line renders `—`, and the total shows "Cannot be calculated: dividend upper rate for 2027/28 is
  not verified." There is no number to mistake for an answer.
- **Caution (amber):** taper applied; PSA reduced; a relief extended the bands; the trading allowance
  would produce a lower profit than the method chosen; input inconsistency.
- **Info (neutral):** the dividend allowance uses band space; NIC is not charged on savings or
  dividends.

The header badge is the global state:

| State | Badge | Meaning |
|---|---|---|
| All constants verified | `Verified · 5 Dec 2026` (green) | Every rate used has a source opened on that date |
| Any unverified constant not used | `Verified · 5 Dec 2026` + note | The unused constant is listed in the drawer |
| Any unverified constant used | `Provisional · rate unverified` (amber) | The total is labelled provisional and the line is marked |

The badge is a link that opens the provenance drawer.

### 6.8 The provenance drawer

A right-hand sheet (full-screen on mobile), headed "Where every number comes from". A table:

| Figure | Value | Provision | Source | Checked | Status |
|---|---|---|---|---|---|
| Dividend upper rate | 35.75% | ITA 2007 s 8(2), as amended by FA 2026 s 4 | link | 5 Dec 2026 | Verified |
| Class 2 small profits threshold | £7,105 | SSCBA 1992 s 11(4); SI 2026/231 | link | 5 Dec 2026 | Verified |
| Trading allowance | £1,000 | ITTOIA 2005 Pt 6A; HMRC guidance | link | 5 Dec 2026 | Guidance |
| Higher rate limit | £125,140 | ITA 2007 s 10(5A) — derived | link | 5 Dec 2026 | Derived |

Plus two paragraphs: "How these were checked" (the sources were opened on the date shown, and the
statutory text was read for the rate, not just the guidance), and "What this is not" (not SRA
material, not advice, not a substitute for the actual exam figures).

The drawer is the only place a rate may be copied from, and every copy includes the date.

### 6.9 Mapping a question's figures into the form

A collapsible panel headed "Turn the question into fields", with a three-column table:

| Words in the question | Field | Why |
|---|---|---|
| "salary of £45,000" | Employment income | Employment income under ITEPA 2003; Class 1, not Class 4 |
| "dividends of £40,000" | Dividends | Top slice; dividend rates; no NIC |
| "trading profit of £60,000" | Trading profit | Already net of expenses; do not deduct the allowance again |
| "paid £800 into a personal pension" | Pension, relief at source | Gross £1,000; extends both bands; reduces ANI |
| "donated £400 under Gift Aid" | Gift Aid | Gross £500; extends both bands; reduces ANI |
| "received £1,200 interest" | Savings interest | After non-savings income; PSA applies |
| "her only income was £900 from tutoring" | Trading profit, full relief | Trading allowance covers it; no tax |

The panel is per-scenario (from `mapping[]`), and a generic version is always available.

### 6.10 Scenario loader

A select at the top of the inputs: **Blank · Sole trader, £60,000 · Director, salary and dividends ·
The £110,000 taper**. Loading a scenario:

1. fills every field and switches the taxpayer type;
2. shows the facts in a collapsible box above the form, with the law-as-of date;
3. shows the "Turn the question into fields" table;
4. hides the expected answer behind "Show the expected result", so the student calculates first;
5. loads the SQE1-style question, if the scenario has one, with five options A–E and a "not a bank
   question" label.

Reset clears to blank and is labelled "discard this attempt", never "undo".

### 6.11 Copy rules

- Header: "Income tax and national insurance" — not "tax".
- Jurisdiction: "England and Wales" everywhere; "UK" is banned.
- Year: "2026/27 (6 April 2026 to 5 April 2027)" on first mention.
- Never a bare percentage: always "35.75% (dividend upper rate)" on first use in a panel.
- Never "you owe"; say "the calculation gives".
- The footer repeats: "Teaching calculator. Not tax advice. Not SRA material."
- The existing simulator blurb in `src/screens/Simulators.tsx` says "Income tax and Class 1 national
  insurance for a sole trader or employee". A sole trader pays Class 2/4, not Class 1. **Change the
  blurb** to "Income tax and national insurance for a sole trader, partner or employee".

### 6.12 Accessibility and performance

- Every input has a programmatic label; the step table has a caption and `scope` attributes.
- The band bar and the marginal chart each have a visually-hidden data table equivalent.
- No meaning by colour alone: patterns on the bar, text labels on chips, `+`/`−` signs on amounts.
- Focus is never trapped in the drawer; Escape closes it; focus returns to the trigger.
- Recalculation is synchronous and local; no network call, no spinner. Target < 16 ms for a full
  recalculation on a 2020 laptop.
- Print stylesheet: A4 portrait, inputs summary, full ledger, provenance table, date.

---

## 7. Worked scenarios

These are the golden tests. All figures are pounds; the engine stores pence. All are England and
Wales, 2026/27, standard PA unless the scenario says otherwise.

### 7.1 Scenario A — sole trader, the band-slice lesson

**Facts.** Amara is a sole trader. Her accounts for the year to 5 April 2027 show turnover of
£84,000 and allowable expenses of £24,000. She bought equipment qualifying for capital allowances
of £0 (fully expensed). She has no other income, no pension and makes no Gift Aid donations. She
claims expenses, not the trading allowance.

**Inputs.** `trade.grossTurnover = 84,000`, `trade.allowableExpenses = 24,000`,
`tradingAllowanceElection = 'none'`.

**Working.**

| Step | Line | Working | Amount | Running |
|---|---|---|---|---|
| 2 | Trading profit | £84,000 − £24,000 | £60,000.00 | £60,000.00 |
| 3 | Total income | | £60,000.00 | £60,000.00 |
| 5 | Adjusted net income | no reliefs | £60,000.00 | £60,000.00 |
| 6 | Personal allowance | ANI ≤ £100,000 | £12,570.00 | |
| 7 | Taxable income | £60,000 − £12,570 | £47,430.00 | £47,430.00 |
| 9 | Basic band | min(£47,430, £37,700) | £37,700.00 | |
| 9 | Higher band | £47,430 − £37,700 | £9,730.00 | |
| 10 | Basic rate | £37,700 × 20% | £7,540.00 | £7,540.00 |
| 10 | Higher rate | £9,730 × 40% | £3,892.00 | £11,432.00 |
| 11 | Class 4 main | £37,700 × 6% | £2,262.00 | £2,262.00 |
| 11 | Class 4 upper | £9,730 × 2% | £194.60 | £2,456.60 |
| 11 | Class 2 | profits ≥ £7,105 → treated as paid | £0.00 | £2,456.60 |
| 12 | **Total** | £11,432.00 + £2,456.60 | | **£13,888.60** |

Effective rate 23.15%. Marginal rate on the next £1 of profit: 42% (40% + 2%).

**Exam question (not a bank question).** "What is Amara's income tax liability for 2026/27?"
A £7,540.00 · B £11,432.00 · C £13,888.60 · D £18,972.00 · E £20,786.00.
Answer B. C adds NIC (the question asks for income tax). D applies 40% to all income above the PA.
E applies 40% to the whole £47,430 and adds NIC.

### 7.2 Scenario B — director, salary and dividends

**Facts.** Ben is a director and employee of a trading company. He is paid a salary of £45,000 and
receives dividends of £40,000 in 2026/27. He has no savings income, no pension contributions and
makes no Gift Aid donations.

**Working.**

| Step | Line | Working | Amount | Running |
|---|---|---|---|---|
| 3 | Employment income | | £45,000.00 | £45,000.00 |
| 3 | Dividends | | £40,000.00 | £85,000.00 |
| 6 | Personal allowance | ANI ≤ £100,000 | £12,570.00 | |
| 7 | Taxable income | £85,000 − £12,570 | £72,430.00 | £72,430.00 |
| 9 | Non-savings taxable | £45,000 − £12,570 | £32,430.00 | |
| 9 | Basic band space left | £37,700 − £32,430 | £5,270.00 | |
| 10 | Non-savings at 20% | £32,430 × 20% | £6,486.00 | £6,486.00 |
| 9 | Dividend nil rate | first £500 of the dividend | £500.00 at 0% | |
| 10 | Dividend ordinary | £4,770 × 10.75% | £512.78 | £6,998.78 |
| 10 | Dividend upper | £34,730 × 35.75% | £12,415.98 | £19,414.76 |
| 11 | Class 1 main | (£45,000 − £12,570) × 8% | £2,594.40 | |
| 11 | Class 1 upper | earnings below £50,270 | £0.00 | £2,594.40 |
| 12 | **Total** | £19,414.76 + £2,594.40 | | **£22,009.16** |

Note the arithmetic in the dividend rows: £500 + £4,770 = £5,270, exactly the basic band space, and
£40,000 − £5,270 = £34,730 in the higher band. The dividend allowance consumed £500 of band space;
it did not reduce the dividend income.

**Exam question (not a bank question).** "What is Ben's income tax liability (before NIC)?"
A £19,414.76 · B £19,468.51 · C £20,786.00 · D £21,432.00 · E £22,009.16.
Answer A. B forgets the dividend allowance. C applies 35.75% to all £40,000. D taxes the dividends
as non-savings income at 40%. E adds Class 1 (right total, wrong question).

### 7.3 Scenario C — the £110,000 taper

**Facts.** Cleo is a sole trader with trading profit of £110,000. No other income, no reliefs.

**Working.**

| Step | Line | Working | Amount | Running |
|---|---|---|---|---|
| 5 | Adjusted net income | | £110,000.00 | |
| 6 | PA reduction | (£110,000 − £100,000) ÷ 2 | £5,000.00 | |
| 6 | Personal allowance | £12,570 − £5,000 | £7,570.00 | |
| 7 | Taxable income | £110,000 − £7,570 | £102,430.00 | £102,430.00 |
| 9 | Basic band | min(£102,430, £37,700) | £37,700.00 | |
| 9 | Higher band | £102,430 − £37,700 | £64,730.00 | |
| 10 | Basic rate | £37,700 × 20% | £7,540.00 | £7,540.00 |
| 10 | Higher rate | £64,730 × 40% | £25,892.00 | £33,432.00 |
| 11 | Class 4 | £37,700 × 6% + £59,730 × 2% | £3,456.60 | |
| 12 | **Total** | | | **£36,888.60** |

Marginal rate on the next £1: 62% (60% income tax + 2% Class 4). This is the scenario that makes
the taper visible.

**Variant for the acceptance tests.** If Cleo also made a Gift Aid donation of £2,000 net:
gross = £2,500; ANI = £107,500; PA = £12,570 − £3,750 = £8,820; basic limit = £40,200; higher limit
= £127,640. Total income and taxable income are **unchanged at £110,000 and £101,180** — the gift
reduces ANI and widens the bands, but is not deducted from income.

---

## 8. Acceptance criteria

Each is testable. "Golden" means the value is fixed by §7.

**Rates and provenance**

1. Every rate, threshold and allowance rendered anywhere in the UI has a visible source chip that
   links to a URL in `TaxYearConfig.sources`, and a "checked on" date. A DOM query for every
   percentage or £ constant finds an adjacent `data-source-id` ancestor.
2. `TaxYearConfig.constants` has no constant with `sourceIds.length === 0`. A unit test fails the
   build if it does.
3. The provenance drawer lists every constant used in the current calculation, with value,
   provision, source, date and status. The list is derived from the calculation, not hand-written.
4. If any constant used has `status !== 'verified'`, `TaxCalculation.fullyVerified === false`, a
   caution warning with code `unverified-rate` is present, and the total is labelled "Provisional".
5. If a required constant has `value === null`, the calculation returns a blocking warning, the
   affected line renders `—`, no total is shown, and no number from a previous year is substituted.

**Arithmetic**

6. Scenario A returns income tax £11,432.00, Class 4 £2,456.60, Class 2 £0, total £13,888.60.
7. Scenario B returns income tax £19,414.76, Class 1 £2,594.40, total £22,009.16.
8. Scenario C returns PA £7,570.00, taxable income £102,430.00, income tax £33,432.00, Class 4
   £3,456.60, total £36,888.60.
9. The sum of `slices[].tax` equals `incomeTax` for every input set.
10. The sum of `ledger` amounts by stage equals each subtotal, and the final running total equals
    `total`.
11. Every `LedgerLine` with a `rateBp` has a `base`, and `amount === round(base × rateBp / 10000)`
    to the penny.
12. No `LedgerLine.formula` is a static string: changing an input changes the formula text. A test
    asserts that the formula for the higher-rate line contains the slice amount.

**Method**

13. Taper: ANI £100,000 → PA £12,570; £100,001 → £12,570 (round-up); £110,000 → £7,570; £125,140 →
    £0; £130,000 → £0.
14. Band extension: with Gift Aid net £2,000 (gross £2,500), basic limit £40,200 and higher limit
    £127,640, and total income is unchanged.
15. PSA: any additional-rate income → £0; any higher-rate income → £500; otherwise £1,000.
16. Starting rate for savings: non-savings taxable income £0 → £5,000 available; £3,000 → £2,000;
    £5,000 or more → £0.
17. Ordering: for the same total income and PA, dividends are always the top slice and savings sit
    above non-savings. A property test over random inputs asserts that swapping a pound between
    non-savings and dividends never lowers the tax.
18. NIC isolation: changing dividends or savings by any amount never changes `nic.total`.
19. NIC base: Class 4 is computed on trading profit, not on taxable income. At £60,000 profit the
    Class 4 is £2,456.60; charging 6% on taxable income (£47,430) would give £2,091.60.
20. Trading allowance: gross £900 → profit £0; gross £1,500 with £200 expenses → allowance method
    gives £500, expenses method gives £1,300, and `auto` chooses £500; a partnership share never
    receives the allowance.

**Arithmetic display**

21. Every tax line shows slice × rate = amount, and the total is the sum of displayed lines. A
    screenshot test fails if a total appears without its constituent lines.
22. The rounded-penny footnote is present whenever any slice rounds.
23. The wrong-method comparison in §4.1 is reproducible from the UI ("show the common error" toggle
    on Scenario A shows £18,972.00 beside £11,432.00).

**UI and access**

24. The band bar exposes a visually-hidden table with one row per band slice, and the chart exposes
    one per marginal-rate segment.
25. All inputs are reachable and operable by keyboard, and the drawer traps no focus.
26. The page states "England and Wales" and the tax year, and contains no occurrence of "UK" as a
    jurisdiction label and no Scottish rate in a calculation.
27. The scenario loader fills every field, shows the expected answer only on request, and the loaded
    inputs reproduce the golden values.
28. Print/export includes the provenance table and the checked-on date.

---

## 9. Open questions

1. **Rates visible or hidden?** The specification says the figures are normally provided, but also
   that long-standing rates may be expected from memory. Should the calculator default to a rate
   card pinned open (teaching the method) or hidden (mimicking the exam)? My recommendation: open by
   default, with a "hide the rates" toggle that leaves the source links in place.
2. **Class 2 in the ledger.** Class 2 is nil for anyone at or above £7,105, so showing a £0 line is
   either the most useful teaching point in the NIC panel or a distraction. My recommendation: show
   it, with the "treated as paid" explanation, because students are still taught that the
   self-employed pay Class 2 and Class 4.
3. **Trading allowance figure.** The £1,000 is verified to HMRC guidance but I did not open the
   subsection of ITTOIA 2005 that states it. Confirm at build and upgrade the provenance to
   `statute`.
4. **Welsh rates.** The 2026/27 Welsh table equals England's. Confirm the Welsh rate resolution for
   the year and decide whether the UI names Wales in the header (it currently says "England and
   Wales" and computes the English table).
5. **2025/26 support.** The income tax and dividend figures are verified; the Class 1 figures were
   not separately opened. Do we want a year selector in v1? If so, open
   `rates-and-thresholds-for-employers-2025-to-2026` first.
6. **Penny policy.** Per-slice rounding is simple and explainable, but HMRC rounds the aggregate and
   a real liability can differ by 1p. Keep per-slice and footnote it, or compute exact and round
   once at the end? My recommendation: per-slice, footnoted, because the student is checking a
   method, not filing a return.
7. **Net-pay pension modelling.** Should a net-pay contribution be shown as a deduction from
   employment income (my model) or as a relief line? The first is how it works; the second is easier
   to compare with relief at source. Keep the first, with a cross-reference in the relief panel.
8. **Gift Aid cap.** The 4× tax-paid cap is a real condition. Do we validate it, or only mention it?
   Validating it needs a circular calculation (the cap depends on the tax, which depends on the
   gift). My recommendation: warn, do not block.
9. **PSA and band extension interaction.** If a Gift Aid donation pulls income back under the higher
   rate limit, the PSA can rise from £500 to £1,000, which changes the tax on savings. The engine
   must compute the PSA from the **post-extension** band position. Confirm the order with a worked
   example before build.
10. **Anti-avoidance.** The specification lists "the scope of anti-avoidance provisions". A
    calculator cannot compute it. Is a static explainer card enough, or does the topic need its own
    content page?
11. **The SRA PDF.** Re-open the FLK1 specification before build and replace the quoted text in §2.1
    with a page reference.
12. **The simulator blurb.** `src/screens/Simulators.tsx` describes the income tax simulator as
    covering "Class 1 national insurance for a sole trader or employee". That is wrong for the sole
    trader. Fix the copy when the simulator ships.

---

## Appendix A — Source register

```json
{
  "S1":  { "label": "GOV.UK, Income Tax rates and Personal Allowances", "url": "https://www.gov.uk/income-tax-rates", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S2":  { "label": "HMRC, Income Tax rates and allowances for current and previous tax years", "url": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past", "kind": "hmrc-publication", "checkedOn": "2026-12-05" },
  "S3":  { "label": "GOV.UK, Tax on dividends", "url": "https://www.gov.uk/tax-on-dividends", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S4":  { "label": "GOV.UK, Tax on savings interest — How much is tax free", "url": "https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S5":  { "label": "GOV.UK, Self-employed National Insurance rates", "url": "https://www.gov.uk/self-employed-national-insurance-rates", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S6":  { "label": "HMRC, Rates and thresholds for employers 2026 to 2027", "url": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S7":  { "label": "GOV.UK, National Insurance rates and categories", "url": "https://www.gov.uk/national-insurance-rates-letters", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S8":  { "label": "HMRC, Tax-free allowances on property and trading income", "url": "https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S9":  { "label": "HMRC, Personal Allowances: adjusted net income", "url": "https://www.gov.uk/guidance/adjusted-net-income", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S10": { "label": "GOV.UK, Tax on your private pension contributions — Tax relief", "url": "https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S11": { "label": "GOV.UK, Tax relief when you donate to a charity — Gift Aid", "url": "https://www.gov.uk/donating-to-charity/gift-aid", "kind": "hmrc-guidance", "checkedOn": "2026-12-05" },
  "S12": { "label": "Income Tax Act 2007, s 35", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/35", "kind": "statute", "provision": "s 35(1)–(3)", "checkedOn": "2026-12-05" },
  "S13": { "label": "Income Tax Act 2007, s 10", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/10", "kind": "statute", "provision": "s 10(2)–(6)", "checkedOn": "2026-12-05" },
  "S14": { "label": "Income Tax Act 2007, s 8", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/8", "kind": "statute", "provision": "s 8(A1), (1)–(3)", "checkedOn": "2026-12-05" },
  "S15": { "label": "Finance Act 2026, s 4", "url": "https://www.legislation.gov.uk/ukpga/2026/11/section/4", "kind": "statute", "provision": "s 4(1)–(2)", "checkedOn": "2026-12-05" },
  "S16": { "label": "Income Tax Act 2007, s 414", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/414", "kind": "statute", "provision": "s 414(2)", "checkedOn": "2026-12-05" },
  "S17": { "label": "Finance Act 2004, s 192", "url": "https://www.legislation.gov.uk/ukpga/2004/12/section/192", "kind": "statute", "provision": "s 192(4)", "checkedOn": "2026-12-05" },
  "S18": { "label": "Social Security Contributions and Benefits Act 1992, s 15", "url": "https://www.legislation.gov.uk/ukpga/1992/4/section/15", "kind": "statute", "provision": "s 15(3), (3ZA)", "checkedOn": "2026-12-05" },
  "S19": { "label": "The Social Security (Contributions) (Rates, Limits and Thresholds Amendments …) Regulations 2026, reg 3", "url": "https://www.legislation.gov.uk/uksi/2026/231/regulation/3", "kind": "statutory-instrument", "provision": "reg 3(a)–(b)", "checkedOn": "2026-12-05" },
  "S20": { "label": "Income Tax Act 2007, s 12", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/12", "kind": "statute", "provision": "s 12(1), (3)", "checkedOn": "2026-12-05" },
  "S21": { "label": "Income Tax Act 2007, s 12A", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/12A", "kind": "statute", "provision": "s 12A(1)–(4)", "checkedOn": "2026-12-05" },
  "S22": { "label": "Income Tax Act 2007, s 12B", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/12B", "kind": "statute", "provision": "s 12B(2)–(4)", "checkedOn": "2026-12-05" },
  "S23": { "label": "Income Tax Act 2007, s 16", "url": "https://www.legislation.gov.uk/ukpga/2007/3/section/16", "kind": "statute", "provision": "s 16(3)–(5)", "checkedOn": "2026-12-05" },
  "S24": { "label": "Income Tax (Trading and Other Income) Act 2005, ss 783A, 783AI", "url": "https://www.legislation.gov.uk/ukpga/2005/5/section/783A", "kind": "statute", "provision": "Pt 6A Ch 1", "checkedOn": "2026-12-05" },
  "S25": { "label": "SQE1 FLK1 Assessment Specification (from 1 September 2026)", "url": "https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-flk1-(from-1-september-2026).pdf", "kind": "sra-specification", "checkedOn": "2026-12-05", "note": "Not opened directly; text surfaced by the search index and cross-checked against data/taxonomy.json. Re-open before build." }
}
```

## Appendix B — Propositions to propose to the settled-rules register

`data/rules.json` currently contains no business-taxation rules. When the first question is
authored, these propositions should be proposed with the question as `evidence`, so the next agent
does not re-research them:

| Candidate rule id | Statement | Authority |
|---|---|---|
| `dividend-allowance-is-a-nil-rate` | The £500 dividend allowance is a 0% rate on the first £500 of dividend income; it is not a deduction from total income, and the £500 still occupies band space. | ITA 2007 ss 8(A1), 13A |
| `gift-aid-extends-both-limits` | A Gift Aid donation increases both the basic rate limit and the higher rate limit by the grossed-up amount; it does not reduce total income, but it does reduce adjusted net income for the personal allowance taper. | ITA 2007 ss 414(2), 35(2) |
| `ras-pension-extends-both-limits` | A relief-at-source pension contribution increases both the basic rate limit and the higher rate limit by the gross amount of the contribution. | FA 2004 s 192(4) |
| `savings-and-dividends-are-top-slice` | Savings income and dividend income are treated as the highest part of total income, with dividends above savings. | ITA 2007 s 16(3)–(5) |
| `psa-turns-on-highest-band` | The personal savings allowance is £1,000, £500 or nil according to whether the individual has any higher-rate or additional-rate income, not according to the band the savings themselves fall in. | ITA 2007 s 12B(2)–(4) |
| `class2-treated-as-paid` | From 6 April 2024 a self-employed person with profits at or above the small profits threshold is treated as having paid Class 2 and pays nothing; Class 2 is voluntary only below the threshold. | SSCBA 1992 s 11; SI 2026/231 |
| `trading-allowance-replaces-expenses` | The £1,000 trading allowance is deducted instead of expenses, cannot create a loss, and is not available on partnership income. | ITTOIA 2005 Pt 6A; HMRC guidance |

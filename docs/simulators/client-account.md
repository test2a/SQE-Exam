# Client account simulator — design document

Status: design draft for implementation. Investigation only; no application code.
Law checked: 5 December 2026. Target: SQE1 FLK2, subject `solicitors-accounts`.
Document owner: simulator design subagent. This document is not SRA material.

---

## 1. Verification log

I opened the primary sources below on 5 December 2026. Where I could not open a source I say so.

| ID | Source | What I read | Opened? |
|---|---|---|---|
| S1 | SRA Accounts Rules 2019, https://www.sra.org.uk/solicitors/standards-regulations/accounts-rules/ | The whole page, rules 1–13, including the “current version in effect from 25 November 2019” statement | Yes |
| S2 | SRA, *Do I need to operate a client account?* (updated 16 February 2023), https://www.sra.org.uk/solicitors/guidance/operate-client-account/ | Q1–Q12 | Yes |
| S3 | SRA, *Helping you keep accurate client accounting records* (updated 25 November 2019), https://www.sra.org.uk/solicitors/guidance/accurate-client-accounting-records/ | Whole guidance | Yes |
| S4 | SRA, *The prescribed circumstances in which you can withdraw client money from client account to pay to a charity of your choice* (current from 25 November 2019), https://www.sra.org.uk/solicitors/standards-regulations/withdraw-client-money/ | Whole statement, including the £500 limit and conditions | Yes |
| S5 | SRA, *Granting authority to withdraw residual client balances* (updated 8 October 2020), https://www.sra.org.uk/solicitors/guidance/general-granting-authority-withdraw-residual-client-balances/ | Whole guidance | Yes |
| S6 | SRA warning notice, *Improper use of client account as a banking facility* (updated 1 March 2023), https://www.sra.org.uk/solicitors/guidance/improper-client-account-banking-facility/ | Whole notice | Yes |
| S7 | SRA Standards and Regulations Glossary, https://www.sra.org.uk/solicitors/standards-regulations/glossary/ | Definitions of client money, mixed payments, disbursements, fees, interest, regulated services, COFA, accounting period, accounting records, third party managed account | Yes |
| S8 | SQE1 FLK2 Assessment Specification (from September 2026), https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-flk2-(from-september-2026).pdf | The “Solicitors Accounts” section, read from the SRA’s indexed text | **No — PDF blocked** (see note) |
| S9 | SQE1 Assessment Specification (from 1 September 2026), https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-assessment-specification-(from-1-september-2026).pdf | Overview, five-option statement, law cut-off | **No — PDF blocked** (read indexed text) |
| S10 | GOV.UK, *VAT rates*, https://www.gov.uk/vat-rates | Standard rate 20%, increased 4 January 2011 | Yes |
| S11 | GOV.UK, *VAT: costs or disbursements passed to customers*, https://www.gov.uk/guidance/vat-costs-or-disbursements-passed-to-customers | The disbursement conditions and recharges | Yes |
| S12 | HMRC VAT Taxable Person Manual VTAXPER46000, https://www.gov.uk/hmrc-internal-manuals/vat-taxable-person/vtaxper46000 | Solicitors: charges eligible/not eligible for disbursement treatment | Yes |
| S13 | HMRC VAT Time of Supply Manual VATTOS8530, https://www.gov.uk/hmrc-internal-manuals/vat-time-of-supply/vattos8530 | Client account receipts and VAT tax points | Yes |
| S14 | SRA consultation annexes, https://www.sra.org.uk/globalassets/documents/sra/consultations/accounts-rules-annexes.pdf | The mapping table showing parts of 2011 rules 20 and 21 merged into 2019 rule 5, read from the SRA’s indexed text | **Partly — PDF not opened in full** |
| S15 | SRA, *Interest rates and the client account* (10 April 2024), https://www.sra.org.uk/sra/news/sra-update-126-interest-rates/ | SRA statement that rule 7 is not prescriptive about rate | Read indexed text, not the page in full |
| S16 | SRA Accounts Rules 2011 (LSB copy), https://legalservicesboard.org.uk/Projects/statutory_decision_making/pdf/2015/20150811_Annex_1_Schedule_2.pdf | Text of 2011 rules 20, 21 and 22, read from search results | **Partly — historical only** |

### 1.1 The rule-number problem — read this before building

**The SRA Accounts Rules 2019 contain rules 1 to 13 only. There is no rule 20 and no rule 21.**

The brief refers to “rule 20” for withdrawal without client authority and asks me to read “rules 20, 21”. Those numbers come from the **SRA Accounts Rules 2011**:

- 2011 rule 20 — withdrawals from a client account;
- 2011 rule 21 — method of and authority for withdrawals from a client account.

The SRA’s consultation annex maps “parts of rules 20 and 21 merged” into **rule 5** of the 2019 Rules. Current law is therefore:

| Subject in the brief | Current 2019 rule | 2011 rule (historical) |
|---|---|---|
| Withdrawal without client authority | **5.1** | 20.1(f) |
| Withdrawals must be authorised and supervised | **5.2** | 21.1–21.4 |
| Sufficient funds for that client | **5.3** | 20.6 |
| Residual balances paid to charity | **5.1(c)** + prescribed circumstances | 20.1(j), 20.2 |
| Interest | **7.1–7.2** | 22 |

**Do not put “rule 20” or “rule 21” in the UI.** If the product wants historical numbering for teaching, label it “2011 rules 20–21, now rule 5” and show both. The default label must be rule 5.

### 1.2 Sources I could not fully open

The SRA’s SQE PDFs (S8, S9) and the consultation annex (S14) would not download in this environment; the site returned an Incapsula challenge instead of the PDF. I read the Solicitors Accounts section from the SRA’s indexed text and cross-checked it against the SRA *Statement of legal knowledge* search result. The section is unambiguous and is quoted in §2.1. **Re-open the PDFs before build** and record the date in the source registry.

The 2019 Rules page itself opened normally. The text below is taken from that page, not from memory.

**Settled-rules register.** `npm run q:rules:index -- --subject solicitors-accounts` returns one accepted rule for this subject: `sra-accounts-only-client-money-gateway` (SRA Accounts Rules 2019, rules 2.1, 2.2 and 2.3; S2 Q2 and Q11). It states that the rule 2.2 exemption applies only where the only client money is within 2.1(d), and once any other client money (such as 2.1(b) stakeholder money) is held, the exemption is lost for the whole holding. Scenario 1 applies that rule directly. I did not find an accepted rule on interest, billing or breach correction, so those sections are researched from S1 and the HMRC sources.

There is **no separate SRA guidance page titled “third-party money”**. The definition is rule 2.1(b), and S2 Q1 gives examples of third-party receipts (mortgage money from a lender, money held for a nursing home resident, and so on). For client-account banking, S6 is the warning notice. For interest, there is no dedicated SRA guidance page in the Accounts Rules guidance list; rule 7 is the source, and S15 is the SRA’s 2024 commentary confirming that the SRA does not prescribe a rate. I used those, not memory.

---

## 2. Scope

### 2.1 What SQE1 actually tests

The SQE1 FLK2 specification places Solicitors Accounts in FLK2 and says it is **“examined in the context of Property Law and Practice and Wills and the Administration of Estates”**. The Solicitors Accounts content is:

> Client money: definition; requirement to pay client money into a client account; circumstances in which client money may be withheld from a client account; repayment; accounting entries required.
>
> Client account: meaning and name of account; obligation not to use client account to provide banking facilities; withdrawals and accounting entries required.
>
> Requirement to keep client money separate from money belonging to the authorised body.
>
> Interest: requirement to pay interest on client money; accounting entries required.
>
> Breach of the SRA Accounts Rules: duty to correct breaches promptly on discovery; accounting entries required.
>
> Requirement to keep and maintain accurate records in client ledgers, including reconciliation of client accounts and a record of bills, to include: disbursements using the agency and principal methods; transfers; submission, reduction and payment of bills including the VAT element; accounting entries required.
>
> Operation of joint account; operation of a client’s own account; third-party managed accounts; obtaining and delivery of accountants’ reports; storage and retention of accounting records.

The specification also says each single-best-answer question has **five possible answers**, and the law cut-off is four calendar months before the first assessment in an assessment window.

### 2.2 What the simulator must do

| SQE1 requirement | Simulator feature |
|---|---|
| Client money definition | A classification step on every receipt: client money under 2.1(a), (b), (c) or (d), or the firm’s own money |
| Pay client money into a client account | Client/business bank account selector; receipt postings; rule 2.3 check |
| Circumstances in which money may be withheld | Rule 2.2 exemption wizard; rule 2.3(a)–(c) exceptions; written alternative arrangement flag |
| Repayment | Rule 2.5 check; residual balance workflow; prescribed circumstances checklist |
| Client account meaning and name | Bank account setup form; rule 3.1/3.2 checks |
| No banking facility | Rule 3.3 check on every payment into/out of the client account; “regulated service” link required |
| Withdrawals and entries | Payment/transfer forms; rule 5.1/5.2/5.3 checks; four-entry transfer |
| Separation of client money | Rule 4.1 check; mixed bank account and mixed payment checks |
| Interest and entries | Interest policy editor; interest calculation; accrual/payment postings; rule 7.1/7.2 check |
| Breach correction and entries | Append-only correction transaction; breach register; rule 6.1 check |
| Accurate records, reconciliation, bills | Client ledger with client and business columns; cash book; list of balances; five-weekly reconciliation; central bills record |
| Agency and principal disbursements | Disbursement form with method, invoice addressee, VAT treatment |
| Transfers | Client-to-business, business-to-client, client-to-client; bill link required for costs |
| Bills, reductions, VAT | Bill builder; VAT at 20%; reduction/credit note; refund |
| Joint account / client’s own account / TPMA | Read-only reference cards in v1; not in the transaction engine (see §2.3) |
| Accountant’s reports / retention | Period-end panel with rule 12.1/12.2/13.1 checks; no report preparation |

### 2.3 What the simulator must not do

**Out of SQE1 scope, or outside this simulator’s purpose:**

- It is not a bank. It does not move real money, connect to a bank, or hold real client data.
- It does not perform AML/KYC, source-of-funds, sanctions or client-onboarding checks.
- It does not calculate SDLT, stamp duty, probate fees, court fees, Land Registry fees or tax. Those are scenario inputs.
- It does not prepare or audit an accountant’s report; it only flags whether rule 12 requires one and whether the rule 12.2 exemption appears to apply.
- It does not model SRA enforcement, disciplinary proceedings, compensation fund claims, interventions or negligence.
- It does not model VAT returns, payroll, accounts preparation, corporation tax or LLP tax.
- It does not model designated client accounts, deposit accounts, joint accounts (rule 9), a client’s own account (rule 10) or third-party managed accounts (rule 11) as transacting accounts in v1. These are reference cards only.
- It does not model legal aid billing, costs assessments, solicitors’ liens, undertakings or foreign/overseas accounts.
- It does not test Scots or Northern Irish law, foreign law or foreign tax.
- It does not edit, approve or “correct” a question in `questions/verified/`. The question bank is read-only.
- It does not reveal a question’s answer before the student submits or asks to see it.
- It does not present itself as official SRA material.

**A scope tension to resolve before build.** The specification says Solicitors Accounts is examined in the context of Property Law and Practice and Wills/Administration of Estates. The verified question `flk2-solicitors-accounts-0001` is a **divorce and financial settlement** question. Two reviewers approved it as in scope, and the task requires it as scenario 1. The simulator must include it, but it should not treat divorce as the normal context. Scenarios 2 and 3 are conveyancing and probate. Flag this to the question-bank owner; do not edit the verified question.

**A data inconsistency.** `flk2-solicitors-accounts-0001.json` has four options (A–D) and `optionsStandard: 4`. AGENTS.md and the SQE1 specification require five options. The simulator must render the options as stored (four for this question), not hard-code five. Do not change the verified file; record the inconsistency in the question-bank audit.

### 2.4 The one-line test for “is this client money?”

A receipt is client money if it is held or received:

- **2.1(a)** relating to regulated services delivered by the firm to a client;
- **2.1(b)** on behalf of a third party in relation to regulated services (for example as agent, stakeholder, or to the sender’s order);
- **2.1(c)** as a trustee or holder of a specified office or appointment; or
- **2.1(d)** in respect of the firm’s fees and any unpaid disbursements, if held or received before delivery of a bill for the same.

If none applies, it is the firm’s own money and belongs in the business account. The simulator must ask the student to choose the basis, not infer it silently.

---

## 3. Verified rule digest

This is the operative content the engine encodes. It is a summary, not a substitute for the source. Rule numbers are the 2019 Rules.

| Rule | Requirement (short) | Used for |
|---|---|---|
| 2.1 | Client money is money held or received (a) for regulated services to a client, (b) for a third party in relation to regulated services, including stakeholder/agent/to sender’s order, (c) as trustee or holder of a specified office, or (d) for fees and unpaid disbursements before a bill. | Classification |
| 2.2 | If the **only** client money is 2.1(d), **and** disbursement money is for costs the firm incurred and is liable for, **and** the firm does not maintain a client account for any other reason, the firm need not hold it in a client account if the client was told in advance where and how it would be held. Rules 2.3, 2.4, 4.1, 7, 8.1(b), 8.1(c) and 12 do not apply to money held outside a client account under this rule. Rule 2.5 still applies. | Exemption wizard |
| 2.3 | Client money must be paid **promptly** into a client account unless (a) 2.1(c) money and payment in would conflict with the office/appointment, (b) it is Legal Aid Agency money for costs, or (c) an alternative arrangement is agreed in the individual circumstances **in writing** with the client or third party. | Receipt check |
| 2.4 | Client money must be available **on demand** unless a written alternative arrangement is agreed with the client or third party. | Deposit/notice check |
| 2.5 | Client money must be returned **promptly** to the client or third party as soon as there is no longer any proper reason to hold it. | Residual check |
| 3.1 | A client account may only be maintained at a **branch (or head office) of a bank or building society in England and Wales**. | Bank setup |
| 3.2 | The client account name must include the **authorised body’s name** and the word **“client”**. | Bank setup |
| 3.3 | A client account must not be used to provide **banking facilities** to clients or third parties. Payments in, transfers and withdrawals must be in respect of **regulated services**. | Banking-facility check |
| 4.1 | Client money must be kept **separate** from money belonging to the firm. | Separation check |
| 4.2 | Funds from **mixed payments** must be allocated promptly to the correct client account or business account. | Split receipt |
| 4.3 | Where client money will be used to pay the firm’s **costs**, the firm must give a **bill of costs or other written notification** to the client or paying party **before** transferring client money, and the payment must be for the **specific sum** in the bill and covered by the money held for that client or third party. | Bill-before-transfer |
| 5.1 | Client money may only be withdrawn (a) for the purpose for which it is held, (b) following instructions from the client or third party, or (c) on the SRA’s prior written authorisation or in prescribed circumstances. | Withdrawal check |
| 5.2 | All withdrawals from a client account must be appropriately **authorised and supervised**. | Withdrawal metadata |
| 5.3 | Client money may only be withdrawn if **sufficient funds are held for that specific client or third party**. | Sufficient-funds check |
| 6.1 | Breaches must be corrected **promptly upon discovery**. Money improperly withheld or withdrawn must be **immediately paid into the account or replaced**. | Breach correction |
| 7.1 | The firm must account to clients or third parties for a **fair sum of interest** on client money held on their behalf. | Interest check |
| 7.2 | A **written agreement** may set a different interest arrangement, but the firm must provide **sufficient information for informed consent**. | Interest policy |
| 8.1(a) | Client ledgers, identified by client name and matter description, must record (i) client money receipts/payments on the **client side**, and (ii) non-client money receipts/payments and bills, including transactions through the firm’s accounts, on the **business side**. | Ledger model |
| 8.1(b) | A **list of all client ledger balances** (liabilities to clients and third parties) with a running total. | Reconciliation |
| 8.1(c) | A **cash book** showing a running total of all transactions through client accounts. | Cash book |
| 8.2 | Bank/building society statements for all client and business accounts **at least every five weeks**. | Reconciliation |
| 8.3 | A reconciliation of **statement balance, cash book balance and client ledger total** **at least every five weeks**, signed by the **COFA or a manager**; differences investigated and resolved. | Reconciliation |
| 8.4 | A readily accessible **central record of all bills** or other written notifications of costs. | Bills |
| 12.1 | If the firm held or received client money in an accounting period, obtain an **accountant’s report within six months** of the period end; deliver it to the SRA within six months if qualified to show a failure that puts client/third-party money at risk. | Period-end |
| 12.2 | No report required if all client money is Legal Aid Agency money, or the **statement/passbook balance** does not exceed an **average of £10,000** and a **maximum of £250,000**. | Period-end |
| 12.3 | “Statement or passbook balance” is the total of all client accounts, joint accounts and clients’ own accounts operated by the firm, as shown by rule 8.2 statements. | Period-end |
| 13.1 | Accounting records must be stored **securely** and retained for **at least six years**. | Retention |
| 9 / 10 / 11 | Joint accounts, client’s own account, third-party managed accounts: special regimes, largely outside Part 2. | Reference cards only |

**VAT is not an SRA Accounts Rule.** The simulator uses HMRC’s tests for a disbursement (agent, client receives the supply, client is liable, client authorised payment, client knew the supplier, separately itemised, exact recharge, additional to the firm’s supply). A true disbursement carries no firm VAT and no input-tax claim. A principal recharge is part of the firm’s supply and carries output VAT at the standard rate (20% at the date of this document).

---

## 4. Data model

### 4.1 Money and dates

All money is **integer pence**. No `number` in pounds, no floating point for money. Rounding is explicit and half-up to the nearest penny.

```ts
/** Integer pence. £3,000.00 is 300000. */
export type Pence = number;

/** YYYY-MM-DD. */
export type ISODate = string;

/** ISO 8601 UTC, e.g. 2026-12-05T11:00:00.000Z. */
export type ISODateTime = string;

export type Side = 'debit' | 'credit';
export type AccountKind = 'client' | 'business';
export type Column = 'client' | 'business' | 'office';
export type ClientMoneyBasis = '2.1(a)' | '2.1(b)' | '2.1(c)' | '2.1(d)';
```

### 4.2 Firm, bank accounts, ledgers

```ts
export interface Firm {
  id: string;
  name: string;                 // authorised body name, used in the client account name
  vatRegistered: boolean;
  vatNumber?: string;
}

export interface BankAccount {
  id: string;
  kind: AccountKind;
  accountName: string;          // client account must contain firm name + "client"
  bankName: string;
  branchName: string;
  branchType: 'branch' | 'head-office';
  branchCountry: 'England and Wales';
  sortCode: string;             // masked in UI, e.g. "12-34-56"
  accountNumber: string;        // masked in UI, e.g. "**** 7890"
  openingBalance: Pence;
  currentBalance: Pence;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  date: ISODate;
  details: string;
  debit: Pence;
  credit: Pence;
  runningBalance: Pence;        // debit-positive, see §4.3
}

export interface LedgerSideState {
  entries: LedgerEntry[];
  debitTotal: Pence;
  creditTotal: Pence;
  balance: Pence;               // debit-positive: Dr 100 => 100, Cr 100 => -100
}

export interface ClientLedger {
  id: string;
  kind: 'client' | 'stakeholder';
  clientId?: string;            // for kind 'client'
  clientName?: string;
  thirdPartyId?: string;        // for kind 'stakeholder'
  thirdPartyName?: string;
  matterId: string;
  matterDescription: string;    // e.g. "Purchase of 12 Elm Road"
  clientSide: LedgerSideState;  // client money: credit balance = firm owes client
  businessSide: LedgerSideState;// firm's money: debit balance = client owes firm
}

export interface OfficeLedger {
  id: string;
  kind:
    | 'profit-costs'
    | 'vat-input'
    | 'vat-output'
    | 'interest-income'
    | 'suspense'
    | 'opening-balances';
  name: string;
  state: LedgerSideState;
}
```

### 4.3 Postings and transactions

Every transaction is a journal. A posting points at a bank account, a client ledger column, or an office ledger. The engine generates `LedgerEntry` records from postings; the student never edits a ledger row directly.

```ts
export type AccountRef =
  | { type: 'bank'; bankAccountId: string }
  | { type: 'client-ledger'; ledgerId: string; column: 'client' | 'business' }
  | { type: 'office-ledger'; ledgerId: string };

export interface Posting {
  id: string;
  transactionId: string;
  account: AccountRef;
  side: Side;
  amount: Pence;                // must be > 0
  details: string;
}

export type TransactionKind =
  | 'opening-balance'
  | 'receipt'
  | 'payment'
  | 'transfer'
  | 'split-receipt'
  | 'bill'
  | 'bill-reduction'
  | 'disbursement'
  | 'interest'
  | 'vat-adjustment'
  | 'correction'
  | 'residual';

export interface TransactionBase {
  id: string;
  kind: TransactionKind;
  date: ISODate;
  narrative: string;
  postings: Posting[];
  source: 'student' | 'scenario' | 'system';
  ruleContext: RuleContext;
  createdAt: ISODateTime;
  correctsTransactionId?: string; // set on a correction
}
```

The discriminated union:

```ts
export interface OpeningBalanceTransaction extends TransactionBase {
  kind: 'opening-balance';
}

export interface ReceiptTransaction extends TransactionBase {
  kind: 'receipt';
  from: Party;
  intoBankAccountId: string;
  clientLedgerId: string;
  basis: ClientMoneyBasis[];    // empty means firm's own money
  isMixed: boolean;
}

export interface PaymentTransaction extends TransactionBase {
  kind: 'payment';
  fromBankAccountId: string;
  to: Party;
  clientLedgerId?: string;
  purpose: string;              // why the money is held / what it pays for
  clientInstructionRef?: string;
  billId?: string;
  disbursementId?: string;
}

export interface TransferTransaction extends TransactionBase {
  kind: 'transfer';
  fromBankAccountId: string;
  toBankAccountId: string;
  fromClientLedgerId: string;
  toClientLedgerId?: string;    // for client-to-client transfers
  reason:
    | 'bill-payment'
    | 'client-to-client'
    | 'client-to-business'
    | 'business-to-client'
    | 'correction'
    | 'refund';
  billId?: string;
  clientInstructionRef?: string;
}

export interface SplitPart {
  amount: Pence;
  isClientMoney: boolean;
  basis?: ClientMoneyBasis[];
  bankAccountId: string;
  clientLedgerId: string;
}

export interface SplitReceiptTransaction extends TransactionBase {
  kind: 'split-receipt';
  from: Party;
  parts: SplitPart[];           // parts must sum to the transaction total
}

export interface BillDeliveryTransaction extends TransactionBase {
  kind: 'bill';
  billId: string;
}

export interface BillReductionTransaction extends TransactionBase {
  kind: 'bill-reduction';
  billId: string;
  profitCostsReduction: Pence;
  vatReduction: Pence;
  reason: string;
}

export interface DisbursementTransaction extends TransactionBase {
  kind: 'disbursement';
  disbursementId: string;
  method: 'agency' | 'principal';
  paidFrom: 'client-account' | 'business-account';
}

export interface InterestTransaction extends TransactionBase {
  kind: 'interest';
  subkind: 'accrual' | 'payment' | 'retention';
  policyId: string;
  periodStart: ISODate;
  periodEnd: ISODate;
  calculation: InterestCalculation;
}

export interface VatAdjustmentTransaction extends TransactionBase {
  kind: 'vat-adjustment';
  vatLedgerId: string;
  direction: 'input' | 'output';
  reason: string;
}

export interface CorrectionTransaction extends TransactionBase {
  kind: 'correction';
  breachId?: string;
  reason: string;
}

export interface ResidualTransaction extends TransactionBase {
  kind: 'residual';
  clientLedgerId: string;
  treatment: 'repayment' | 'charity' | 'sra-authority';
  prescribedCircumstances?: PrescribedCircumstances;
  sraAuthorityRef?: string;
}

export type Transaction =
  | OpeningBalanceTransaction
  | ReceiptTransaction
  | PaymentTransaction
  | TransferTransaction
  | SplitReceiptTransaction
  | BillDeliveryTransaction
  | BillReductionTransaction
  | DisbursementTransaction
  | InterestTransaction
  | VatAdjustmentTransaction
  | CorrectionTransaction
  | ResidualTransaction;

export interface Party {
  id: string;
  name: string;
  kind: 'client' | 'third-party' | 'supplier' | 'court' | 'hmrc' | 'bank' | 'charity';
}
```

### 4.4 Bills, disbursements, interest

```ts
export interface Disbursement {
  id: string;
  type: 'agency' | 'principal';
  supplier: string;
  invoiceAddressee: 'client' | 'firm';
  net: Pence;
  vat: Pence;
  gross: Pence;                 // net + vat
  paidFrom?: 'client-account' | 'business-account';
  paidAt?: ISODate;
  billId?: string;
  reimbursedAt?: ISODate;
}

export interface BillReduction {
  id: string;
  date: ISODate;
  profitCostsReduction: Pence;
  vatReduction: Pence;
  reason: string;
}

export interface Bill {
  id: string;
  number: string;
  clientId: string;
  matterId: string;
  date: ISODate;
  deliveredAt?: ISODateTime;
  profitCostsNet: Pence;
  vatOnProfitCosts: Pence;
  disbursements: Disbursement[];
  total: Pence;
  status: 'draft' | 'delivered' | 'part-paid' | 'paid' | 'reduced';
  reductions: BillReduction[];
  centralRecordId: string;      // rule 8.4
}

export interface InterestPolicy {
  id: string;
  annualRateBps: number;        // 200 = 2.00%; basis points avoid floating point
  rateSource: 'scenario' | 'firm-policy';
  rateSourceUrl?: string;       // scenario terms or rule 7 link
  dayCount: 365 | 366;
  method: 'simple-daily';
  deMinimis: Pence;
  written: boolean;
  informedConsent: boolean;
  effectiveFrom: ISODate;
  termsRef: string;
}

export interface InterestCalculation {
  principal: Pence;
  annualRateBps: number;
  days: number;
  dayCount: 365 | 366;
  grossInterest: Pence;
  deMinimis: Pence;
  payable: Pence;
  rounding: 'half-up-to-penny';
}

export interface PrescribedCircumstances {
  clientTraced: boolean;
  reasonableSteps: string[];
  charityName: string;
  charityNumber: string;
  indemnity: boolean;
  centralRegisterRef: string;
  noCostsDeducted: boolean;
}
```

### 4.5 Rule context, breaches, reconciliation, state

```ts
export interface RuleContext {
  clientId?: string;
  matterId?: string;
  isClientMoney: boolean;
  clientMoneyBasis?: ClientMoneyBasis[];
  regulatedServiceRef?: string;  // required for rule 3.3
  purpose?: string;
  clientInstructionRef?: string;
  billId?: string;
  authorisedBy?: string;
  authorisedAt?: ISODateTime;
  exemption2_2?: Exemption2_2;
  vat?: VatContext;
}

export interface Exemption2_2 {
  claimed: boolean;
  onlyClientMoneyIs2_1d: boolean;
  disbursementsFirmLiable: boolean;
  noOtherClientAccount: boolean;
  clientInformedInAdvance: boolean;
  whereAndHowHeld?: string;
}

export interface VatContext {
  rateBps: number;              // 2000 = 20%
  treatment: 'agency-no-vat' | 'principal-input-output' | 'firm-supply-output' | 'outside-scope';
  inputVat: Pence;
  outputVat: Pence;
  sourceUrl: string;
}

export interface RuleRef {
  instrument: 'SRA Accounts Rules 2019' | 'SRA Accounts Rules 2011' | 'HMRC VAT' | 'SQE1 specification';
  rule: string;                 // "4.1", "5.1(c)", "12.2", not "rule 20"
  url: string;
  lawAsOf: ISODate;
}

export interface Breach {
  id: string;
  checkId: string;
  rule: RuleRef;
  transactionId: string;
  message: string;
  severity: 'breach' | 'warning';
  discoveredAt: ISODate;
  correctedAt?: ISODate;
  correctionTransactionId?: string;
  status: 'open' | 'corrected' | 'accepted';
}

export interface Reconciliation {
  id: string;
  bankAccountId: string;
  date: ISODate;
  statementBalance: Pence;
  cashBookBalance: Pence;
  clientLedgerCreditTotal: Pence;
  clientLedgerDebitBalances: Array<{ ledgerId: string; amount: Pence }>;
  difference: Pence;
  signatory: string;            // COFA or manager
  signedAt: ISODateTime;
  notes: string;
}

export interface BookState {
  firm: Firm;
  scenarioId: string;
  bankAccounts: BankAccount[];
  clientLedgers: ClientLedger[];
  officeLedgers: OfficeLedger[];
  bills: Bill[];
  interestPolicies: InterestPolicy[];
  transactions: Transaction[];
  breaches: Breach[];
  reconciliations: Reconciliation[];
  clock: ISODate;
}
```

### 4.6 Scenarios and expected state

```ts
export interface Scenario {
  id: string;
  title: string;
  questionId?: string;
  practiceArea: 'property' | 'wills-estates' | 'other';
  lawAsOf: ISODate;
  facts: string;
  question?: {
    options: Array<{ key: string; text: string }>; // render as stored; do not assume 5
    answer: string;
    reasoning: string;
    whyWrong: Record<string, string>;
  };
  openingBalances: OpeningBalance[];
  presetTransactions: Transaction[];
  tasks: ScenarioTask[];
  expected: ExpectedState;
  ruleOutcomes: Array<{ checkId: string; expected: 'pass' | 'fail' | 'not-applicable'; note: string }>;
}

export interface OpeningBalance {
  account: AccountRef;
  side: Side;
  amount: Pence;
  details: string;
}

export interface ScenarioTask {
  id: string;
  prompt: string;
  kind: 'classify' | 'post' | 'reconcile' | 'answer' | 'correct';
  completed: boolean;
}

export interface ExpectedState {
  clientLedgerBalances: Record<string, { client: Pence; business: Pence }>;
  bankBalances: Record<string, Pence>;
  officeBalances: Record<string, Pence>;
  billTotals: Record<string, Pence>;
  breachIds: string[];
}
```

### 4.7 Bookkeeping conventions

These conventions are the heart of the simulator. They follow the SRA guidance that books should be kept on the **double-entry principle** (S3) and rule 8.1’s two-sided client ledger.

**Debit and credit are sides, not good and bad.** Use these rules every time:

| Account | Debit means | Credit means | Normal balance |
|---|---|---|---|
| Client cash book (asset) | Money in | Money out | Debit |
| Business cash book (asset) | Money in | Money out | Debit |
| Client ledger — client side (liability to client) | Reduce what the firm owes the client (payment out) | Increase what the firm owes the client (receipt) | Credit |
| Client ledger — business side (receivable from client) | Increase what the client owes the firm (bill/expense) | Reduce what the client owes the firm (payment) | Debit |
| Profit costs (income) | Reduction/credit note | Bill for profit costs | Credit |
| VAT output (liability) | Reduction/credit note | VAT charged on the firm’s supply | Credit |
| VAT input (recoverable) | VAT paid to a supplier | Utilisation/adjustment | Debit |
| Interest income | Reduction | Interest retained under a 7.2 agreement | Credit |

**The client ledger has two columns and they are never netted.** A credit on the client side is client money; a debit on the business side is a debt. Netting them would understate the money held for clients and break the reconciliation. The UI shows both balances separately. A debit balance on the client side is a red flag (rule 5.3); a credit balance on the business side is a red flag (the firm owes the client and must refund or transfer promptly).

**The client cash book is not the client ledger.** The cash book records movements through the client bank account; the client ledger records the liability to each client. Rule 8.1(c) requires a cash book with a running total; rule 8.1(a) requires the ledger. Both must exist.

**Every transaction is balanced.** The invariant is:

```ts
function assertBalanced(tx: Transaction): void {
  const dr = tx.postings
    .filter(p => p.side === 'debit')
    .reduce((sum, p) => sum + p.amount, 0);
  const cr = tx.postings
    .filter(p => p.side === 'credit')
    .reduce((sum, p) => sum + p.amount, 0);
  if (dr !== cr) throw new UnbalancedTransactionError(tx.id, dr, cr);
}
```

**Append-only.** A posted transaction is never deleted or silently edited. A mistake is corrected by a new `correction` transaction that reverses the wrong posting and posts the correct one. This is both good bookkeeping and the only way to show rule 6.1 remediation honestly. The audit trail is the record.

**Chronological order.** Entries are sorted by transaction date and then by `createdAt`; the UI warns if a student backdates an entry. Rule 8.1 requires accurate, contemporaneous and chronological records.

### 4.8 Canonical journals

These are the postings the engine must generate. Amounts are pounds in the table for readability; code uses pence.

| Event | Debit | Credit |
|---|---|---|
| Client money received into client bank | Client cash book | Client ledger — client side |
| Client money paid out of client bank | Client ledger — client side | Client cash book |
| Firm’s own money received into business bank | Business cash book | Office ledger (income/suspense) |
| Bill delivered — profit costs | Client ledger — business side | Profit costs |
| Bill delivered — VAT on profit costs | Client ledger — business side | VAT output |
| Bill delivered — output VAT on a principal recharge | Client ledger — business side | VAT output |
| Client pays a bill into business bank | Business cash book | Client ledger — business side |
| Pay a bill from client money (four entries) | Client ledger — client side **and** business cash book | Client cash book **and** client ledger — business side |
| Agency disbursement paid from client bank | Client ledger — client side | Client cash book |
| Agency disbursement paid from business bank | Client ledger — business side | Business cash book |
| Principal disbursement paid from business bank | Client ledger — business side (net) **and** VAT input (VAT) | Business cash book (gross) |
| Interest received into client bank | Client cash book | Client ledger — client side |
| Interest paid to client | Client ledger — client side | Client cash book |
| Interest retained by firm under a 7.2 agreement | Client ledger — client side **and** business cash book | Client cash book **and** interest income |
| Bill reduction before payment | Profit costs **and** VAT output | Client ledger — business side |
| Bill reduction after payment, refund from business to client bank | Client ledger — business side **and** client cash book | Business cash book **and** client ledger — client side |
| Correct client money wrongly held in business bank | Client ledger — business side (reverse the wrong credit) **and** client cash book | Client ledger — client side **and** business cash book |
| Residual paid to charity (≤ £500, prescribed circumstances) | Client ledger — client side | Client cash book |
| Residual repaid to client | Client ledger — client side | Client cash book |

**Why the bill-before-transfer journal has four entries.** The client ledger pair (Dr client side, Cr business side) moves the liability; the cash pair (Dr business cash, Cr client cash) moves the money. Both pairs are needed. Showing only the ledger pair leaves the bank accounts wrong; showing only the cash pair leaves the client’s debt outstanding.

**Why the principal disbursement is not debited twice.** At payment, the net is debited to the business side and the VAT to VAT input. At billing, only the profit costs and the output VAT (including VAT on the recharged net) are debited. Debiting the net again would double-count the client’s debt. The UI must show a “already posted at payment” badge on the principal disbursement line.

---

## 5. Rules engine

### 5.1 How it runs

1. The student submits an entry. The engine builds a balanced transaction, or rejects it as malformed.
2. The engine posts it to the ledger/cash book and recomputes running balances.
3. `evaluate(state, tx)` runs every check. Each check returns `pass`, `fail` or `not-applicable`, with evidence.
4. A `fail` creates or updates a `Breach` record. `warning` records are shown but do not block a “compliant” outcome.
5. The rules panel lists the results. A breach remains open until a `correction` transaction is posted and the check passes again.
6. The engine **allows** a student to post an entry that breaches a rule, because the breach is the lesson. It blocks only malformed entries: unbalanced, non-positive amount, missing ledger, or a bank account that does not exist. For a client-side debit it shows a confirmation: “This will breach rule 5.3. Post anyway?”
7. Every check carries a `RuleRef` with a URL and `lawAsOf`. The UI renders the link. No bare rule number, rate or threshold.

### 5.2 Checks

| ID | Rule | Trigger | Message the student sees | Severity |
|---|---|---|---|---|
| R01 | 4.1, 2.3 | Any client money held in a business bank account; or a receipt of client money posted to the business account | “This is client money, but it is in the business account. Rule 4.1 requires client money to be kept separate from the firm’s money, and rule 2.3 requires prompt payment into a client account. Transfer it to the client account.” | Breach |
| R02 | 2.2 | The firm claims the no-client-account exemption and any condition fails: not only 2.1(d); disbursement not the firm’s liability; firm maintains a client account for another reason; client not told in advance where/how the money would be held | “The rule 2.2 exemption is not available. It applies only where the only client money is fees or unpaid disbursements within 2.1(d), the disbursements are the firm’s liability, the firm does not maintain a client account for any other reason, and the client was told in advance where and how the money would be held. Here [reason]. Pay the money into a client account under rule 2.3.” | Breach |
| R03 | 4.1, 4.2 | A client bank account contains firm money, or a business bank account contains client money; or a mixed payment is posted wholly to one account | “This account holds both client money and the firm’s money. Rule 4.1 requires separation. If a single payment mixed the two, rule 4.2 requires you to allocate it promptly to the correct client and business accounts. Split the receipt.” | Breach |
| R04 | 4.3 | A transfer from client to business for fees or disbursements where no delivered bill/written notification exists; or the amount exceeds the specific sum in the bill; or the amount is not covered by the money held for that client | “You are using client money to pay the firm’s costs. Rule 4.3 requires a bill or other written notification of the costs to be given to the client or paying party before the transfer, and the payment must be for the specific sum in that bill and covered by the money held for this client. Deliver the bill first, then transfer only that sum.” | Breach |
| R05 | 5.1 | A payment or transfer from the client account with no purpose, no client/third-party instruction, and no SRA authorisation or prescribed circumstance | “This withdrawal has no client instruction and no stated purpose. Rule 5.1 permits withdrawal only for the purpose for which the money is held, on the client’s or third party’s instructions, or on SRA authorisation or in prescribed circumstances. Record the instruction or authority before posting.” | Breach |
| R06 | 5.2 | A client-account withdrawal without `authorisedBy` and `authorisedAt` | “Rule 5.2 requires every withdrawal from a client account to be appropriately authorised and supervised. Record who authorised this payment and when.” | Warning |
| R07 | 5.3 | A payment/transfer exceeds the client-side balance for that client; or the client-side balance becomes a debit; or the client bank account is overdrawn | “There is not enough money held for this client. Rule 5.3 prohibits withdrawing more than is held for that specific client or third party. Pay from the business account and bill the client, ask the client to top up, or reduce the payment.” | Breach |
| R08 | 2.5, 5.1(c) | The matter is closed or there is no proper reason to hold; a client-side credit balance remains with no repayment; or a residual is paid to charity over £500 or without the prescribed circumstances | “The matter has closed but £X is still held for the client. Rule 2.5 requires client money to be returned promptly once there is no longer a proper reason to hold it. If the client cannot be traced, a residual of £500 or less may be paid to charity only in the prescribed circumstances; over £500 needs SRA authority.” | Breach or warning |
| R09 | 7.1, 7.2 | Client money has been held for a period (excluding money held outside a client account under a valid rule 2.2 exemption, where rule 7 is disapplied) and no fair sum of interest has been accounted for; or the firm relies on a written arrangement without sufficient information/informed consent | “Client money has been held for X days and no fair sum of interest has been accounted for. Rule 7.1 requires a fair sum; rule 7.2 allows a different written arrangement only with sufficient information for informed consent. Apply the firm’s written policy or account for a fair sum.” | Breach or warning |
| R10 | 2.3 | Client money is not in a client account by the end of the scenario’s prompt-payment window | “This client money was received on X and paid into the client account on Y. Rule 2.3 requires prompt payment. The Rules do not define ‘promptly’; this scenario uses a [1 banking day] teaching assumption. If the delay is unjustified, treat it as a breach of 2.3.” | Warning; breach if never paid in |
| R11 | 2.1(b), 2.3 | A stakeholder/agent/to-sender’s-order receipt is not classified as client money, or is not paid into the client account | “This is third-party money held as stakeholder, agent or to the sender’s order. Rule 2.1(b) makes it client money when held in relation to regulated services, and rule 2.3 requires prompt payment into a client account unless a 2.3 exception applies. Record it on a stakeholder/third-party ledger.” | Breach |
| R12 | 3.1, 3.2 | Client account is not at a branch or head office of a bank/building society in England and Wales; or its name lacks the firm’s name or the word “client” | “A client account must be at a branch or head office of a bank or building society in England and Wales (rule 3.1), and its name must include the firm’s name and the word ‘client’ (rule 3.2). Correct the account details before using it.” | Breach |
| R13 | 3.3 | A payment into, transfer from, or withdrawal from the client account is not linked to regulated services; or the firm is holding funds for a client’s convenience | “This payment does not appear to relate to regulated services delivered by the firm. Rule 3.3 prohibits using a client account as a banking facility; payments in, transfers and withdrawals must be in respect of regulated services.” | Breach |
| R14 | 2.4 | Client money is placed on notice/term/time deposit without a written alternative arrangement | “Client money must be available on demand unless a written alternative arrangement is agreed with the client or third party (rule 2.4). This placement is not available on demand.” | Warning or breach |
| R15 | 8.1, 8.4 | A client ledger lacks the client name/matter description; a client-money entry is on the business side or a bill/non-client entry is on the client side; the cash book lacks a running total; a bill is missing from the central record | “The client ledger must identify the client and matter and record client money on the client side and non-client money and bills on the business side (rule 8.1(a)). The cash book must show a running total (8.1(c)), and bills must be in a central record (8.4). Complete the missing record.” | Warning |
| R16 | 8.2, 8.3 | More than five weeks since the last statements/reconciliation; statement balance, cash book balance and client ledger total differ; no COFA/manager sign-off | “Rule 8.3 requires a reconciliation of the bank statement balance, cash book balance and client ledger total at least every five weeks, signed off by the COFA or a manager. The difference is £X; investigate and resolve it before sign-off.” | Warning or breach |
| R17 | 6.1 | A breach is open and no correction has been posted; or the correction was not prompt after discovery | “A breach has been found. Rule 6.1 requires you to correct it promptly upon discovery; money improperly withheld or withdrawn must be paid back or replaced immediately. Post the correcting entries and record the remedy.” | Breach |
| R18 | 12.1, 12.2 | Period end with client money held, or a joint account/client’s own account operated as signatory; no accountant’s report within six months; a qualified report not delivered; the exemption is claimed but not met | “The firm held client money (or operated a joint/client’s own account) in the accounting period. Rule 12.1 requires an accountant’s report within six months of the period end, and delivery to the SRA within six months if qualified. The rule 12.2 exemption applies only if all client money is Legal Aid Agency money or the statement/passbook balance is within the average £10,000 and maximum £250,000 limits.” | Warning or breach |
| R19 | 13.1 | An accounting record is deleted or scheduled for deletion before six years | “Accounting records must be stored securely and retained for at least six years (rule 13.1). Do not delete this record.” | Warning |
| R20 | HMRC VAT (not SRA) | Bill total does not equal its components; VAT charged on a true agency disbursement; input VAT claimed on an agency disbursement; principal net debited twice; output VAT missing on a principal recharge | “The bill does not add up, or VAT is being charged on an agency disbursement. A payment is a VAT disbursement only if the HMRC conditions are met; the firm does not charge VAT on a true disbursement and does not reclaim its VAT. A principal recharge is part of the firm’s supply and carries output VAT. Correct the bill.” | Warning (tax error) |
| R21 | 4.3(c), 2.5, 8.1(a)(ii), 8.4 | A bill is reduced after payment and no credit note/refund is posted; the refund comes from the wrong account; VAT is not reduced | “The bill has been reduced. Reverse the profit costs and VAT, credit the client’s business side, and refund the difference promptly (rule 2.5). The refund should come from the business account because the bill was paid into it. Do not take more client money.” | Warning or breach |
| R22 | 2.5, 4.1 | A business-side credit balance remains after an overpayment or bill reduction | “The client has a credit balance on the business side. That money is client money; it must be refunded or transferred to the client account promptly (rule 2.5), not retained in the business account.” | Warning |
| R23 | 5.3, 8.3 | Client bank balance is negative, or is less than the aggregate client ledger credit balances | “The client bank account is overdrawn, or holds less than the total client ledger balances. Rule 5.3 prohibits using one client’s money for another. Investigate and replace the shortfall immediately under rule 6.1.” | Breach |

### 5.3 Checks that are deliberately not “breach” checks

- **Prompt payment (R10).** Rule 2.3 says “promptly” but sets no period. The SRA guidance says the firm must have a clear process; it does not say “next day”. The simulator uses a scenario-level `promptPaymentWindow` (default one banking day) and labels it a **teaching assumption**, not law. If the money never reaches a client account, R01 is the hard breach.
- **Interest (R09).** Rule 7.1 says “fair sum”; it sets no rate, no formula and no de minimis. The scenario’s written policy supplies the rate and de minimis. The UI must label those as **scenario assumptions** and link to rule 7, not present them as SRA rates.
- **Accountant’s report (R18).** Rule 12.2’s “average of £10,000” is not defined in the Rules. The simulator should show “average of the statement balances at each five-weekly reconciliation” as its method and label it an assumption. Do not tell a student the firm is definitely exempt.
- **VAT (R20).** This is an HMRC tax check, not an SRA breach. The message must say “tax error”, not “breach of the Accounts Rules”.

### 5.4 Data the engine needs on every entry

The entry form must require:

- date, amount, narrative;
- client and matter (or third party and matter);
- client-money basis (or “firm’s own money”);
- bank account in and, for a payment, bank account out;
- purpose and, for a client withdrawal, the client/third-party instruction reference or the SRA authority/prescribed circumstance;
- authoriser and time for a client withdrawal (rule 5.2);
- bill ID for a client-to-business costs transfer (rule 4.3);
- VAT treatment and rate for a bill or disbursement;
- for a stakeholder receipt, the third party and the capacity (stakeholder/agent/to sender’s order);
- for a residual, the prescribed-circumstances checklist or SRA authority reference.

If a required field is missing, the form shows the check that will fail before the student posts. That is formative, not a block, except for malformed entries.

### 5.5 Breach lifecycle

```
detected (transaction posted)
  -> open (rules panel red; R17 active)
  -> corrected (correction transaction posted; relevant check passes)
  -> closed (R17 passes; audit trail shows original + correction)
```

A correction transaction must:

1. reverse the wrong posting (or reclassify it), and
2. post the correct treatment, and
3. link to the breach and the original transaction.

The engine must not allow “delete entry”. If the student wants to start again, use **Reset**, which is a separate scenario action and is clearly labelled as discarding the attempt, not as a correction.

---

## 6. Worked scenarios

All figures are pounds in the document; the engine stores pence. All names are fictional. “Dr” and “Cr” follow §4.7.

### 6.1 Scenario 1 — fees/disbursements plus stakeholder money (verified Q0001)

**Source question:** `flk2-solicitors-accounts-0001`, revision 2, verified. Two approvals. It has **four** options (A–D); render them as stored.

**Facts loaded:** A client in a divorce and financial settlement. On Monday the firm receives:

1. £3,000 from the client, described as an advance against the firm’s future costs and against a court fee which the firm will pay on her behalf and for which the firm will be liable to the court.
2. £175 from her brother, with written instructions to hold it as a stakeholder until the financial settlement is concluded.

The firm does not presently operate a client account and holds no other client money. A partner says the two payments are treated the same way because both are held for someone other than the firm.

**Approved answer: C** — both sums must be paid promptly into a client account unless an alternative arrangement is agreed in writing with the client or the third party for whom the money is held.

**Opening balances**

| Account | Dr | Cr |
|---|---:|---:|
| Business bank account (firm’s own money) | £10,000.00 | |
| Client bank account | £0.00 | |
| Client ledger — Client (divorce) | | £0.00 |
| Stakeholder ledger — Brother | | £0.00 |

**Task 1 — open a client account.** The firm has no client account. It must open one at a branch or head office of a bank or building society in England and Wales (rule 3.1), named with the firm’s name and the word “client” (rule 3.2), e.g. “Example Firm LLP Client Account”. The opening-balance journal is against the office `opening-balances` ledger; it is not part of the student’s task.

**Entries**

| # | Date | Entry | Debit | Credit | Amount |
|---|---|---|---|---|---:|
| 1 | Mon | Receive client’s £3,000 advance into client bank | Client cash book | Client ledger — Client, client side | £3,000.00 |
| 2 | Mon | Receive brother’s £175 stakeholder money into client bank | Client cash book | Stakeholder ledger — Brother, client side | £175.00 |

**Expected ledgers**

| Ledger | Client Dr | Client Cr | Client balance | Business Dr | Business Cr | Business balance |
|---|---:|---:|---:|---:|---:|---:|
| Client ledger — Client (divorce) | £0.00 | £3,000.00 | **Cr £3,000.00** | £0.00 | £0.00 | £0.00 |
| Stakeholder ledger — Brother | £0.00 | £175.00 | **Cr £175.00** | £0.00 | £0.00 | £0.00 |

| Cash book | Dr | Cr | Balance |
|---|---:|---:|---:|
| Client cash book | £3,175.00 | £0.00 | **Dr £3,175.00** |
| Business cash book | £10,000.00 opening | £0.00 | **Dr £10,000.00** |

**Reconciliation**

| Item | Amount |
|---|---:|
| Client bank statement balance | £3,175.00 |
| Client cash book balance | £3,175.00 |
| Client ledger credit balances (client £3,000 + stakeholder £175) | £3,175.00 |
| Difference | £0.00 |

**Rule outcome**

| Check | Result | Why |
|---|---|---|
| R01 client money in business account | Pass | Both receipts are in the client account. |
| R02 rule 2.2 exemption | Pass — not claimed | The exemption is unavailable: the £175 is 2.1(b) money, so the “only 2.1(d)” gateway fails. Opening a client account for the £175 also fails 2.2(b). |
| R10 prompt payment | Pass | Both receipts are paid in on the day of receipt; the scenario window is one banking day. |
| R11 third-party money | Pass | The £175 is recorded on a stakeholder ledger as 2.1(b) money. |
| R12 account name/bank | Pass | “Example Firm LLP Client Account” at an England and Wales branch. |
| R15 records | Pass | Client/matter identified; client side used for client money; cash book running total. |

**Why C is right.** The £3,000 is client money under 2.1(d): fees and an unpaid disbursement received before a bill. The £175 is client money under 2.1(b): money held as a stakeholder in relation to regulated services. Rule 2.2 is not a free-standing “fees can stay in the business account” rule; it applies only if the **only** client money is 2.1(d). The stakeholder money defeats that condition for the whole holding. S2 Q11 confirms that once the firm starts to receive other types of client money, the Accounts Rules apply in their entirety and the money must go into a client account or an alternative arrangement must be considered. No 2.3(c) written alternative is in the facts, so the default in 2.3 applies: both sums must be paid promptly into a client account. The firm must open one complying with 3.1/3.2.

**Implementation note on 2.1(a) vs 2.1(d).** The question’s reasoning also labels the £3,000 as 2.1(a). If the simulator tags it as both 2.1(a) and 2.1(d), a naive “only 2.1(d)” test will fail even before the stakeholder money is considered. For the 2.2 gateway, classify the £3,000 under **2.1(d)** (its operative basis). A 2.1(a) tag may be shown as a secondary description but must not defeat the gateway. The reviewer’s caveat on Q0001 says the 2.1(a) reference is surplus.

**What the student sees if they choose wrong**

| Choice | Rule panel says | Ledger effect |
|---|---|---|
| A (2.2 exemption for the £3,000, same footing for the brother) | R02 fails: the £175 is 2.1(b), so the exemption is unavailable for the whole holding. R01/R11 fail if the money is in the business account. | £3,175 in business cash; client/stakeholder liabilities still credited but not backed by client money. |
| B (neither sum is client money) | R01 and R11 fail: 2.1(d) makes pre-bill fees/unpaid disbursements client money; 2.1(b) makes stakeholder money client money. | The receipts are treated as firm income; the client/stakeholder liabilities disappear. |
| D (both in business account because no other client money) | R01 fails: rule 4.1 is not conditional on already holding client money. R02 fails because 2.1(b) money is held. | £3,175 in business cash. |
| C (correct) | All checks pass. | £3,175 in client cash; client £3,000 Cr; stakeholder £175 Cr. |

### 6.2 Scenario 2 — conveyancing bill, agency and principal disbursements, VAT, transfer and reduction

**Why this shape:** it mirrors the SQE1 style of the sample questions on paying a disbursement (agency vs principal), the maximum transfer from client money, and the VAT element of a bill. It uses a conveyancing matter, which is the specification’s context.

**Facts:** Example Firm LLP acts for Mrs A Patel on the purchase of 12 Elm Road. The firm is VAT-registered. On 1 May the client pays £5,000 on account of costs into the client account. The firm:

- pays the HM Land Registry registration fee of £300 from the client account — an agency disbursement, client liable, no VAT;
- receives an invoice for a search pack of £250 plus £20% VAT (£50), addressed to the **firm**, and pays £300 from the business account — a principal disbursement;
- delivers a bill on 10 May: profit costs £1,200 + VAT £240; recharged search pack £250 + VAT £50; paid Land Registry fee £300 (no VAT); total £2,040;
- transfers the amount due from the client account to the business account;
- on 15 May reduces the bill by £100 + VAT £20 because of a complaint, and refunds the £120 to the client account.

**Opening balances**

| Account | Dr | Cr |
|---|---:|---:|
| Business bank account | £10,000.00 | |
| Client bank account | £0.00 | |
| Client ledger — Mrs A Patel, 12 Elm Road | | £0.00 |
| Office ledgers (profit costs, VAT input, VAT output) | £0.00 | £0.00 |

**Entries**

| # | Date | Entry | Debit | Credit | Amount |
|---|---|---|---|---|---:|
| 1 | 1 May | Client pays £5,000 on account into client bank | Client cash book | Client ledger — client side | £5,000.00 |
| 2 | 2 May | Pay HM Land Registry fee from client bank (agency, no VAT) | Client ledger — client side | Client cash book | £300.00 |
| 3 | 3 May | Pay search pack invoice from business bank (principal: net + input VAT) | Client ledger — business side £250; VAT input £50 | Business cash book | £300.00 |
| 4 | 10 May | Deliver bill: profit costs + VAT, plus output VAT on the principal recharge | Client ledger — business side | Profit costs £1,200; VAT output £290 | £1,490.00 |
| 5 | 10 May | Transfer the bill debt from client to business | Client ledger — client side £1,740; business cash book £1,740 | Client cash book £1,740; client ledger — business side £1,740 | £1,740.00 |
| 6 | 15 May | Reduce bill by £100 + VAT £20 | Profit costs £100; VAT output £20 | Client ledger — business side | £120.00 |
| 7 | 15 May | Refund £120 from business bank to client bank | Client ledger — business side £120; client cash book £120 | Business cash book £120; client ledger — client side £120 | £120.00 |

**Why the bill line is £1,490, not £1,740.** The £250 net principal disbursement was already debited to the business side at payment (#3). The bill adds only £1,200 profit costs + £240 VAT + £50 output VAT on the recharged £250. The client’s business-side debt is therefore £250 + £1,490 = £1,740. The £300 Land Registry fee is a **paid agency disbursement**: it was already paid from the client account at #2, so it appears on the bill for information but creates no new business-side debit. The bill total is £2,040; the amount to transfer is £2,040 − £300 = £1,740. This is the “maximum transfer” shape.

**Expected ledgers**

| Ledger | Client Dr | Client Cr | Client balance | Business Dr | Business Cr | Business balance |
|---|---:|---:|---:|---:|---:|---:|
| Client ledger — Mrs A Patel, 12 Elm Road | £300.00 + £1,740.00 = £2,040.00 | £5,000.00 + £120.00 = £5,120.00 | **Cr £3,080.00** | £250.00 + £1,490.00 + £120.00 = £1,860.00 | £1,740.00 + £120.00 = £1,860.00 | **£0.00** |

| Office ledger | Dr | Cr | Balance |
|---|---:|---:|---:|
| Profit costs | £100.00 | £1,200.00 | **Cr £1,100.00** |
| VAT output | £20.00 | £290.00 | **Cr £270.00** |
| VAT input | £50.00 | £0.00 | **Dr £50.00** |
| Net VAT due (output − input) | | | **Cr £220.00** |

| Cash book | Dr | Cr | Balance |
|---|---:|---:|---:|
| Client cash book | £5,000.00 + £120.00 = £5,120.00 | £300.00 + £1,740.00 = £2,040.00 | **Dr £3,080.00** |
| Business cash book | £10,000.00 opening + £1,740.00 = £11,740.00 | £300.00 + £120.00 = £420.00 | **Dr £11,320.00** |

**Bill proof**

| Bill component | Net | VAT | Gross |
|---|---:|---:|---:|
| Profit costs | £1,200.00 | £240.00 | £1,440.00 |
| Principal disbursement — search pack | £250.00 | £50.00 | £300.00 |
| Agency disbursement — Land Registry fee (paid) | £300.00 | £0.00 | £300.00 |
| **Total** | **£1,750.00** | **£290.00** | **£2,040.00** |

**Reconciliation**

| Item | Amount |
|---|---:|
| Client bank statement balance | £3,080.00 |
| Client cash book balance | £3,080.00 |
| Client ledger credit balance | £3,080.00 |
| Difference | £0.00 |

**Rule outcome**

| Check | Result | Why |
|---|---|---|
| R04 bill before transfer | Pass | The bill was delivered on 10 May before the £1,740 transfer on 10 May; the transfer is for the specific sum in the bill and covered by the client’s balance. |
| R07 sufficient funds | Pass | Client side is £5,000 − £300 − £1,740 + £120 = £3,080 Cr. |
| R15 records | Pass | Client/matter identified; both sides used correctly; bill in central record. |
| R20 VAT | Pass | Agency Land Registry fee has no VAT; principal search pack has £50 input VAT and £50 output VAT on recharge; profit costs VAT £240; bill total £2,040. |
| R21 bill reduction/refund | Pass | £100 + £20 reversed; £120 refunded from business to client; client side restored. |
| R22 business-side credit | Pass | Business side returns to £0. |
| R08 residual | Pass | No residual; the £3,080 is still held for the client for the purchase. |

**Error paths**

| Mistake | Checks | What the student sees |
|---|---|---|
| Transfer £2,040 instead of £1,740 | R07 and R04 fail | “Only £1,740 is due: the £300 Land Registry fee was already paid from the client account. The transfer must be for the specific sum in the bill and covered by the money held.” |
| Transfer before delivering the bill | R04 fails | “Rule 4.3 requires the bill or written notification before the transfer.” |
| Pay the search pack from the client account | R04/R20 fail | “The invoice is addressed to the firm; this is a principal disbursement. Pay it from the business account, record input VAT, and recharge it with output VAT.” |
| Charge VAT on the Land Registry fee | R20 fails | “The Land Registry fee is an agency disbursement; the firm does not charge VAT on it and does not reclaim VAT on it.” |
| Reduce the bill but do not refund | R21/R22/R08 fail | “The £120 is client money. Reverse the costs/VAT and refund it promptly.” |
| Refund the £120 from the client account | R07/R21 fail | “The £120 was paid into the business account with the bill. Refund it from the business account; taking it from the client account would use money held for the client.” |

### 6.3 Scenario 3 — client money wrongly banked, correction, interest and repayment

**Why this shape:** it maps to the SQE1 “breach of the Accounts Rules — duty to correct promptly; accounting entries required” and “interest — accounting entries required” topics. It uses a probate/estate matter, which is the specification’s context.

**Facts:** Example Firm LLP acts for the executors of the estate of Mr J Cole. On 1 March the firm receives £10,000, the sale proceeds of 4 Oak Villas, and the bookkeeper pays it into the **business** account by mistake. The firm discovers the mistake on 11 March and corrects it the same day. The money remains in the client account until 30 May, when the firm repays the client £10,000 plus interest. The firm’s written interest policy, signed by the executors before the matter began, provides:

- 2.00% per annum, simple, calculated daily;
- 365-day year;
- interest accrues on client money from the date of receipt, whether or not it was correctly banked;
- interest is paid only if the total exceeds £25.00;
- sufficient information was given for informed consent (rule 7.2).

**Opening balances**

| Account | Dr | Cr |
|---|---:|---:|
| Business bank account | £10,000.00 | |
| Client bank account | £0.00 | |
| Client ledger — Estate of Mr J Cole, 4 Oak Villas | | £0.00 |
| Interest policy | — | — |

**Preset wrong entry (posted before the student starts)**

| # | Date | Entry | Debit | Credit | Amount |
|---|---|---|---|---|---:|
| 0 | 1 Mar | Sale proceeds paid into business bank; recorded as a business-side credit | Business cash book | Client ledger — business side | £10,000.00 |

The preset entry is deliberately wrong. It is a **credit on the business side**, which means “the firm owes the client”, but the money is in the firm’s bank account. R01 and R22 flag it immediately. The student’s task is to correct it, not to delete it.

**Entries**

| # | Date | Entry | Debit | Credit | Amount |
|---|---|---|---|---|---:|
| 1 | 11 Mar | Correct: reverse the business-side credit, record the client-side liability, move the cash | Client ledger — business side £10,000; client cash book £10,000 | Client ledger — client side £10,000; business cash book £10,000 | £10,000.00 |
| 2 | 30 May | Interest accrued for 90 days at 2.00% (gross £49.32; above £25 de minimis) | Client cash book | Client ledger — client side | £49.32 |
| 3 | 30 May | Repay capital and interest to the client | Client ledger — client side | Client cash book | £10,049.32 |

**Interest calculation**

```
principal        = £10,000.00 = 1,000,000p
annual rate      = 2.00%      = 200 basis points
days             = 90         (1 March to 30 May; exclude first day, include last)
day count        = 365
gross interest   = 1,000,000 × 200 × 90 / (10,000 × 365)
                 = 4,931.5068p
                 = 4,932p = £49.32 (half-up to the nearest penny)
de minimis       = £25.00
payable          = £49.32
```

The 90 days are 1 March to 30 May 2026: March 30 days (2–31), April 30, May 30. The policy counts from receipt, so the 10 days in the business account are included. That is a **scenario assumption**; rule 7.1 does not expressly resolve interest on misheld money (see §9).

**Expected ledgers**

| Ledger | Client Dr | Client Cr | Client balance | Business Dr | Business Cr | Business balance |
|---|---:|---:|---:|---:|---:|---:|
| Client ledger — Estate of Mr J Cole | £10,049.32 | £10,049.32 | **£0.00** | £10,000.00 | £10,000.00 | **£0.00** |

| Cash book | Dr | Cr | Balance |
|---|---:|---:|---:|
| Client cash book | £10,000.00 + £49.32 = £10,049.32 | £10,049.32 | **£0.00** |
| Business cash book | £10,000.00 opening + £10,000.00 wrong receipt = £20,000.00 | £10,000.00 correction | **£10,000.00** (back to opening) |

**Rule outcome**

| Check | Result | Why |
|---|---|---|
| R01 client money in business account | **Breach — corrected** | The £10,000 was client money under 2.1(a) and sat in the business account from 1 to 11 March. Rule 4.1 and 2.3 were breached. |
| R17 breach correction | Pass | The firm discovered the breach on 11 March and corrected it the same day. Rule 6.1 requires prompt correction upon discovery. |
| R09 interest | Pass | £49.32 is a fair sum under the written policy; it exceeds the £25 de minimis; it is paid. Rule 7.1/7.2. |

**Teaching note — breach duration vs correction duty.** The 2.3/4.1 breach lasted 10 days, but rule 6.1’s “promptly upon discovery” clock starts on 11 March, when the firm discovered it. The firm corrected it the same day. Do not label the 10-day pre-discovery period as a rule 6.1 breach; label it as the duration of the 2.3/4.1 breach, and show the correction date separately.
| R08 residual/repayment | Pass | Capital and interest are repaid; the client ledger is zero. Rule 2.5. |
| R22 business-side credit | Pass after correction | The preset business-side credit is reversed. |
| R19 retention | Pass | The audit trail keeps the wrong entry and the correction for six years. |

**What the student sees at each stage**

1. **Load:** the preset wrong entry is visible; R01 is red; R22 is amber; the client side is zero and the business side is £10,000 Cr. The task says “the money is in the wrong bank account — correct it.”
2. **Correct:** the student posts the four-entry correction. R01 and R22 close; R17 shows “corrected on 11 March”; the client side becomes £10,000 Cr and the business side zero.
3. **Interest:** the student enters the policy dates. The app calculates £49.32 and previews Dr client cash / Cr client ledger. R09 passes.
4. **Repay:** the student pays £10,049.32. Client ledger and client cash return to zero; R08 passes. The final trial balance shows no client money.

**Error paths**

| Mistake | Checks | What the student sees |
|---|---|---|
| Delete the wrong entry instead of correcting it | R17/R19 | “A posted entry cannot be deleted. Rule 6.1 requires a correction and the audit trail must show what happened.” |
| Correct the ledger but not the bank (or vice versa) | R01/R23 | “The client ledger and the client bank account must both move. The reconciliation still shows client money in the business account.” |
| Leave the £10,000 on the business side | R22/R01 | “The business-side credit means the firm owes the client, but the money is in the business account. Move it to the client account and the client side.” |
| Pay no interest | R09 | “Client money was held for 90 days. Rule 7.1 requires a fair sum; the written policy gives £49.32.” |
| Pay only £25 (the de minimis) | R09 | “The de minimis is a threshold, not the amount. The policy says interest is paid if it exceeds £25; the fair sum is £49.32.” |
| Leave £49.32 in the client account after repaying £10,000 | R08 | “There is no longer any proper reason to hold the £49.32. Return it promptly under rule 2.5.” |

---

## 7. UI specification

### 7.1 Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Client account simulator   [Scenario: Q0001]   lawAsOf 05 Dec 2026  Sources │
│                                                            [Reset] [Help]  │
├───────────────────────────┬───────────────────────────────┬─────────────────┤
│ SCENARIO                  │ ENTRY                         │ RULES           │
│ Facts / question          │ Type: Receipt | Payment | ... │ 3 need attention│
│ Options A–D (if linked)   │ Date, amount, client/matter   │ R01 ...         │
│ Task checklist            │ Bank in/out, basis, purpose   │ R02 ...         │
│ [Check answer]            │ Bill / authority reference    │ R11 ...         │
│                           │ Preview postings (Dr/Cr)      │ [Show source]   │
│                           │ [Post entry]                  │                 │
├───────────────────────────┴───────────────────────────────┴─────────────────┤
│ LEDGERS   [Client ledgers] [Office ledgers] [Cash book] [Trial balance]     │
│ Client ledger — Client:  Date | Details | Client Dr | Client Cr | Balance   │
│                                              | Business Dr | Business Cr |  │
├─────────────────────────────────────────────────────────────────────────────┤
│ BANK RECONCILIATION                                                         │
│ Statement £____  Cash book £____  Ledger total £____  Difference £____      │
│ Next due: __  Signed off by: ____  [Reconcile]                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

Desktop: three columns, then full-width ledgers and reconciliation. Phone: one column; scenario, entry, rules, ledgers (horizontal scroll), reconciliation. Minimum width 360px. Tables scroll inside their own `overflow-x:auto` container; the page never scrolls sideways.

### 7.2 Panels

**Header.** Scenario name, question ID if linked, `lawAsOf`, a “Sources” link, Reset, Help. A persistent line: “Independent study tool. Not SRA material. Figures are fictional.” No SRA logo, no “official”.

**Scenario panel.**
- Facts in plain text, exactly as the scenario/question stem.
- If linked to a question: the options A–E (or A–D as stored), radio buttons, “Check answer”. Do not show the key or reasoning before submission.
- Task checklist: “Open a client account”, “Post the receipts”, “Reconcile”, “Answer the question”, “Correct the breach”. Ticks update as the student acts.
- A “Show me” disclosure with the rule hint, collapsed by default.

**Entry panel.**
- Segmented control: Receipt, Payment, Transfer, Split receipt, Bill, Bill reduction, Disbursement, Interest, Correction, Residual.
- Common fields: date, amount, narrative, client, matter.
- Receipt: payer, bank account in, basis (2.1(a)/(b)/(c)/(d)/firm’s own), stakeholder capacity, “mixed payment?”.
- Payment: bank account out, payee, purpose, client instruction reference, authoriser/time, bill/disbursement link.
- Transfer: from/to bank, from/to ledger, reason, bill, instruction.
- Bill: profit costs net, VAT rate, disbursements (agency/principal), invoice addressee, total, “delivered” checkbox, central record ID.
- Disbursement: method (agency/principal), supplier, invoice addressee, net/VAT/gross, paid from.
- Interest: policy, period start/end, principal, rate, days, de minimis, preview calculation.
- Correction: original transaction, breach, reverse/reclassify, correct treatment.
- Residual: treatment (repayment/charity/SRA authority), prescribed-circumstances checklist, charity details, authority reference.
- **Preview postings** table always visible before posting: each line shows account, Dr/Cr, amount, and a running “Debits = Credits” check. If unbalanced, the Post button is disabled with a plain explanation. If balanced but a rule will fail, show an amber “This will breach R04 — post anyway?” confirmation.
- Amount input accepts `3000`, `3,000`, `£3,000.00`; parses to pence; displays £ with two decimals. Never uses `parseFloat` for arithmetic after parsing; parse to integer pence.

**Ledgers panel.**
- Tabs: Client ledgers, Office ledgers, Cash book, Trial balance.
- Client ledger table columns exactly: Date | Details | Client Dr | Client Cr | Client balance | Business Dr | Business Cr | Business balance. Running balances after every row. Do not net the two sides.
- A red badge on a client-side debit; an amber badge on a business-side credit; a tooltip with the relevant check.
- Office ledgers: profit costs, VAT input, VAT output, interest income, suspense, opening balances, with Dr/Cr/balance.
- Cash book: client and business columns, running totals.
- Trial balance: total debits = total credits; a visible “balanced” tick. If not balanced, the app is in a bug state, not a student error.
- Every ledger row links to its transaction and to the rule result it triggered.

**Rules panel.**
- Grouped: Client money; Withdrawals and costs; Interest and residual; Records and reconciliation; Breach and period end; Tax; Bill changes.
- Each row: status icon (pass/fail/warning/not applicable), rule number (2019 numbering), short label, message, “What the rule says”, “Why this entry”, “How to fix”, source link.
- Filter: “All”, “Needs attention”, “Breaches only”. A summary count at the top.
- Clicking a failure scrolls the relevant ledger row into view and highlights it.
- The panel updates after every entry. It never says “illegal”; it says “breach of the SRA Accounts Rules” or “tax error”.
- “Source” opens the SRA/GOV.UK page in a new tab with `rel="noopener noreferrer"`. No source is fetched at runtime.

**Bank reconciliation panel.**
- Statement date, statement balance input (simulated statement; the scenario supplies it or the student enters it).
- Computed cash book balance and client ledger total (credit balances only; debit balances listed separately, not netted — SRA guidance S3).
- Difference, with “unpresented cheques” and “outstanding lodgements” inputs if the scenario uses them.
- “Next due” date = last reconciliation + 35 days; red if overdue (rule 8.3).
- Sign-off: name/role (COFA or manager), date/time; required for a pass.
- “Reconcile” records a `Reconciliation`; “Resolve difference” opens a note field. Differences do not disappear by editing the statement balance without a note.

**Scenario picker.**
- Cards:
  1. “Fees and stakeholder money” — Q0001, client/third-party money, 4 options.
  2. “Conveyancing bill” — agency/principal, VAT, transfer, reduction.
  3. “Breach and interest” — probate, correction, interest.
  4. “Free practice” — blank client/matter, student chooses facts.
- Each card shows practice area, topics, `lawAsOf`, and estimated time. “Start” loads the scenario; “Preview facts” opens a read-only drawer.
- Question-linked cards read the question JSON; they do not write to it.

**Reset.**
- Confirm dialog: “This discards your entries and returns to the opening balances. It is not a correction.”
- Clears entries, breaches, reconciliations, answer state; re-seeds opening balances; keeps the selected scenario.
- If browser storage is enabled, removes the simulator namespace key only. It does not touch the question bank or other app data.
- No page reload required; if the app reloads, the scenario starts fresh unless persistence is explicitly on.

### 7.3 What the student sees at each step

| Step | Student sees | App does |
|---|---|---|
| 1. Load scenario | Facts, opening balances, task list, rules panel “not yet assessed” or opening checks | Seeds `BookState`; runs opening checks; hides the answer |
| 2. Classify a receipt | “Why is this client money?” with 2.1(a)–(d) and “firm’s own money”; a short definition for each | Tags the receipt; previews the postings; warns if the chosen basis conflicts with the facts |
| 3. Post | Ledger tables update; cash book updates; rules panel shows pass/fail; first failure is highlighted | Validates balance/amount; posts; recomputes; creates breach records |
| 4. Correct a breach | Breach card with “Correct this”; correction form pre-filled with the original; audit trail shows both entries | Posts a correction transaction; closes the breach if the check passes; keeps the original |
| 5. Reconcile | Statement/cash book/ledger figures; difference; sign-off fields; five-week due date | Computes; records a `Reconciliation`; flags R16 if overdue/different/unsigned |
| 6. Answer | Question options; “Check answer” disabled until a selection; after submission, correct option, reasoning, whyWrong | Compares to the stored answer; reveals the stored reasoning/whyWrong; links each option to the ledger/rule result |
| 7. Review | “Show expected ledgers” side-by-side diff against the student’s ledgers; “Show rule outcome” | Compares `ExpectedState`; explains differences; does not overwrite the student’s entries |
| 8. Reset | Confirmation; fresh opening balances | Clears state; re-seeds; no server call |

### 7.4 How a question’s answer becomes visible

There are two modes, selected by a toggle:

- **Study mode (default):** the rules panel is live after every entry. The MCQ answer is still hidden until “Check answer”. The student can post the entries first, see the rule panel, then answer.
- **Exam mode:** the rules panel is hidden until the student submits the answer. The entry form is available only after submission, as a debrief. This mirrors the closed-book exam.

For Q0001:

1. The facts load as scenario 1. The four options A–D appear exactly as stored. The answer key and reasoning are not in the DOM until submission (do not hide with CSS only).
2. The student can answer first or post first.
3. On “Check answer”, the app shows C, the stored reasoning, and the `whyWrong` for A, B and D. It also opens the ledger trace: the £3,000 client-side credit and the £175 stakeholder credit, both in the client bank.
4. If the student chose A, the rule panel highlights the £175 receipt and says: “The 2.1(b) stakeholder money defeats the 2.2 gateway. The £3,000 cannot use the exemption while the firm holds the £175.”
5. If the student posted the money to the business account, the ledger shows business cash £3,175 and R01 red; the answer explanation points to the same rule.

For a non-question scenario, “Show expected ledgers” reveals the expected balances and the rule outcome; the approved answer concept does not apply.

### 7.5 Visual and interaction rules

- Money right-aligned, tabular figures, `£3,000.00`; never `£3000` or `£3,000.0`.
- Dr/Cr labels always visible; do not rely on colour. Red = client-side debit or breach; amber = warning; green = pass. Icons and text accompany colour.
- Keyboard: all forms tabbable; tables have row/column headers; the rules panel is a list with buttons, not clickable divs only.
- Screen reader: announce the posting preview total and the first new rule failure after posting (`aria-live="polite"`).
- No motion beyond a subtle highlight; respect `prefers-reduced-motion`.
- The source link is always visible next to a rule number, rate or threshold. For a scenario assumption, the badge says “Scenario assumption” and the link goes to the rule that permits the arrangement (for example rule 7.2 for an interest policy).
- The app is usable offline after first load; no runtime API.

---

## 8. Acceptance criteria

These are testable. “Must” means the build is not accepted without it.

### 8.1 Bookkeeping and arithmetic

1. **Postings always balance.** For every transaction, `sum(debit postings) === sum(credit postings)`; every posting amount is a positive integer pence. A property-based test generates 10,000 random receipts, payments, transfers, bills, reductions and corrections and asserts the invariant.
2. **The trial balance balances.** After any sequence of transactions, total debits = total credits across all ledgers and cash books. The UI shows a “balanced” tick.
3. **The client account equation holds.** `client bank balance = Σ(client ledger client-side credit balances) − Σ(client-side debit balances) + Σ(stakeholder credit balances)`, with debit balances listed separately and never netted against credits. A test asserts this after every scenario step.
4. **No floating-point money.** All stored amounts are integer pence. VAT and interest use integer basis points and an explicit half-up rounding function. A test with £0.01 and £0.05 amounts checks rounding.
5. **The client side never silently goes negative.** A client-side debit creates R07 and a visible red badge; it is not hidden by a business-side credit.
6. **No deletion.** There is no API or UI path that removes a posted transaction. Corrections are new transactions linked to the original; Reset is a separate, confirmed action that discards the whole attempt.

### 8.2 Law and sources

7. **Every rule number, rate and threshold shown has a source link.** The UI renders an anchor for each `RuleRef`, `VatContext` and threshold. A test walks the rendered rules panel and asserts every rule/rate/threshold element contains a non-empty `href` to an approved source.
8. **No bare “rule 20” or “rule 21”.** A lint test fails the build if the strings “rule 20” or “rule 21” appear as current-law labels. Historical references must say “2011 rules 20–21, now rule 5”.
9. **`lawAsOf` is visible.** Every scenario and every rule result displays the law date. The app does not hard-code a law date in a component; it reads the scenario/source registry.
10. **VAT rate is sourced.** The default is 20.00%, with a link to GOV.UK VAT rates and an `effectiveFrom` of 4 January 2011. A rate change is a registry change, not a component edit.
11. **Interest is not presented as an SRA rate.** The rate, day count and de minimis are labelled “Scenario assumption” or “Firm’s written policy”, with a link to rule 7.2. A test asserts no interest rate is labelled “SRA rate”.
12. **The £500 residual threshold and £10,000/£250,000 accountant’s-report thresholds link to their sources.** A test asserts the exact threshold values come from the source registry, not from literals in components.

### 8.3 Scenarios

13. **Scenario 1 reproduces Q0001.** Opening: no client account, no client money. Posting the two receipts to the client account yields client cash £3,175.00, client ledger client Cr £3,000.00, stakeholder Cr £175.00, business cash unchanged. The answer is C. Posting either receipt to business triggers R01/R02/R11 as specified. The question’s four options render as stored.
14. **Scenario 2 reproduces the expected ledgers.** Final client ledger client Cr £3,080.00; business side £0.00; client cash Dr £3,080.00; business cash Dr £11,320.00; profit costs Cr £1,100.00; VAT output Cr £270.00; VAT input Dr £50.00; bill total £2,040.00; transfer £1,740.00; refund £120.00. R04/R07/R20/R21/R22 pass. A transfer before the bill fails R04; a £2,040 transfer fails R07/R04.
15. **Scenario 3 reproduces the breach and interest.** Preset wrong entry gives business cash Dr £10,000 and client ledger business Cr £10,000; R01/R22 fail. The correction gives client ledger client Cr £10,000 and client cash Dr £10,000; R01/R22 pass; R17 pass. Interest is £49.32; repayment £10,049.32; final client ledger and client cash are zero; business cash returns to £10,000. Omitting interest fails R09; leaving £49.32 fails R08.
16. **Scenario picker and reset.** Starting a scenario, leaving it and returning does not leak balances between scenarios. Reset returns to the exact opening balances and clears breaches, reconciliations and answer state.
17. **Question data is read-only.** The simulator reads question JSON and never writes to `questions/verified/`, `questions/pending/` or `src/generated/`. A test snapshots the question files before and after a simulator run and asserts no change.

### 8.4 Privacy, storage and network

18. **Nothing leaves the browser.** After the static app loads, there are zero network requests: no `fetch`, XHR, WebSocket, beacon, analytics or error reporting. A Playwright test intercepts all requests and asserts only the initial static assets.
19. **No server-side storage.** The app is static; there is no API, database, login or cloud sync. All state is in memory. If persistence is added, it is `localStorage` under one namespace, opt-in, and cleared by Reset; a test asserts the key and the clear behaviour.
20. **No real client data.** All scenarios use fictional names and amounts. There is no field for a real client’s address, date of birth, bank details or identification. A test asserts the scenario fixtures contain no real-looking personal data.
21. **No tracking.** No cookies, no fingerprinting, no third-party scripts. Source links are ordinary anchors; they do not load an iframe or a pixel.

### 8.5 UX and accessibility

22. **Keyboard and screen reader.** Every form field has a label; every table has headers; the rules panel is a list of buttons; the first new failure is announced; the app is fully operable without a mouse.
23. **Colour is not the only signal.** Dr/Cr, pass/fail and breach/warning all have text and icons.
24. **Responsive.** Usable at 360px wide; tables scroll inside their own container; no horizontal page scroll.
25. **Answer hiding.** The correct option, reasoning and `whyWrong` are not present in the DOM before submission in exam mode; in study mode the MCQ key is still hidden until “Check answer”. A test inspects the DOM before submission.
26. **No false authority.** The disclaimer “Independent study tool. Not SRA material.” is visible on every scenario; no SRA logo or official branding is used.

---

## 9. Open questions

These are the points I could not confirm from a primary source, or where the product needs a decision. Each says what I would do by default.

1. **Rules 20 and 21 do not exist in the 2019 Rules.** I verified the 2019 Rules have rules 1–13. The brief’s “rule 20” is the 2011 withdrawal rule, now rule 5. **Decision needed:** show 2019 numbering only (recommended), or show both with a “2011 → 2019” mapping. Do not label rule 5 as rule 20.

2. **The SQE1 PDFs were blocked in this environment.** I read the Solicitors Accounts section from the SRA’s indexed text and cross-checked the Statement of Legal Knowledge, but I did not open the PDF itself. **Action:** re-open S8/S9 before build and record the date in the source registry. If the text differs, this document’s scope table must be updated.

3. **“Promptly” in rule 2.3 has no defined period.** The Rules and the SRA guidance require a prompt process but do not say “same day” or “next banking day”. The simulator’s one-banking-day window is a teaching assumption. **Decision needed:** keep one banking day with a visible “teaching assumption” label (recommended), or let each scenario set its own window.

4. **Interest on money that should have been in a client account.** The 2011 rules expressly applied the interest duty to money that should have been held in a client account but was not. The 2019 rule 7.1 says “any client money held by you on their behalf” and does not expressly address the misheld period. Scenario 3’s written policy covers it from receipt; that is fair, but it is a scenario assumption. **Decision needed:** confirm with a lawyer whether the default should include the breach period. Do not state a legal conclusion in the UI.

5. **Interest rate, day count and de minimis are not SRA rules.** Rule 7.1 says “fair sum”; rule 7.2 permits a written different arrangement with informed consent. There is no prescribed rate, formula or de minimis. The £50 threshold in pending Q0002 is a contractual term, not a rule. **Decision needed:** ensure every interest figure is labelled as a scenario/firm policy and links to rule 7.2.

6. **The £500 residual threshold is a prescribed circumstance, not a general licence.** Rule 2.5 requires prompt repayment. A residual of £500 or less may go to charity only if the prescribed conditions are met; over £500 needs SRA authority. **Decision needed:** should the simulator ever let a student “write off” a residual without the checklist? Recommended: no; the charity path requires every condition and a central register entry.

7. **Rule 12.2’s “average of £10,000” is undefined.** The Rules do not say how to average the statement/passbook balance. The simulator proposes an average of the balances at each five-weekly reconciliation and labels it an assumption. **Decision needed:** confirm the averaging method, or show “exemption may apply — check with the reporting accountant” rather than a definitive yes/no.

8. **Rule 3.1 and digital banks.** The rule says a branch or head office of a bank or building society in England and Wales. A digital bank may have a head office but no customer branch. **Decision needed:** confirm that a head office account qualifies; the simulator should not decide. Default: accept `branchType: 'head-office'` with a note.

9. **The verified Q0001 is a divorce matter, but the SQE1 specification says accounts are examined in the context of Property Law and Practice and Wills/Administration of Estates.** The question was verified by two reviewers. **Decision needed:** keep it as scenario 1 because the task requires it, but flag the scope tension to the question-bank owner; do not use it as the model for new questions. This is a question-bank issue, not a simulator issue.

10. **Q0001 has four options, but SQE1 and AGENTS.md require five.** The simulator renders the stored four. **Decision needed:** the question-bank owner should decide whether Q0001 needs a fifth option and a new revision; the simulator must not change it.

11. **Rule 4.3 and reimbursement of an agency disbursement paid from the business account.** Rule 4.3 applies to “costs”, which the glossary defines as fees and disbursements, and requires a bill or written notification before transferring client money. Some secondary sources suggest a firm may reimburse an agency disbursement without a bill. I applied the strict rule 4.3 reading. **Decision needed:** confirm with a lawyer; if the strict reading is wrong, add an exception to R04 for an agency disbursement reimbursement with the client’s authority.

12. **VAT disbursement treatment is fact-specific.** HMRC’s eight conditions decide whether a payment is a true disbursement; the invoice addressee, liability, authorisation, exact recharge and separate itemisation all matter. The simulator models a clear agency/principal split; it does not give tax advice. **Decision needed:** keep the “tax error, not SRA breach” label and a link to HMRC; do not let the simulator decide a borderline search fee.

13. **“Third-party money” is not a separate legal category from client money in rule 2.1(b).** It is client money only when held “in relation to regulated services delivered by you”. A payment held for a third party outside regulated services may not be client money. **Decision needed:** require a `regulatedServiceRef` on every 2.1(b) receipt; flag the edge case rather than guess.

14. **Rule 8.1(a)(ii) and the business side of the client ledger.** The rule requires non-client money and bills on the business side, but does not prescribe a single software layout. The two-column model here is the standard solicitors’ ledger convention, not a statutory form. **Decision needed:** keep the two-column model; it is the one SQE1 questions use (see the sample Q27 joint stakeholder ledger and Q45 transfer).

15. **The 2019 Rules page says “current version in effect from 25 November 2019”, but I did not find a later amendment.** The SRA’s December 2025 consultation did not change the Rules in the immediate term. **Action:** re-check the SRA page before build; if an amendment has commenced, update the rule digest and the source registry.

16. **The £50 de minimis in pending Q0002.** The question is pending, and one of its two reviews is from the author’s model family and expressly does not count as an independent vote. It is a useful interest fixture, but it is not a second verified authority. **Decision needed:** do not rely on Q0002 as settled law; use rule 7 and the scenario’s written policy.

---

## 10. Source registry for the UI

Every entry in this table must exist in `sources.ts` with the URL and `checkedAt`. The UI renders the link, never a bare number.

| ID | Label | URL |
|---|---|---|
| S1 | SRA Accounts Rules 2019 | https://www.sra.org.uk/solicitors/standards-regulations/accounts-rules/ |
| S2 | SRA — Do I need to operate a client account? | https://www.sra.org.uk/solicitors/guidance/operate-client-account/ |
| S3 | SRA — Accurate client accounting records | https://www.sra.org.uk/solicitors/guidance/accurate-client-accounting-records/ |
| S4 | SRA — Prescribed circumstances (residual balances) | https://www.sra.org.uk/solicitors/standards-regulations/withdraw-client-money/ |
| S5 | SRA — Residual client balances guidance | https://www.sra.org.uk/solicitors/guidance/general-granting-authority-withdraw-residual-client-balances/ |
| S6 | SRA — Banking facility warning notice | https://www.sra.org.uk/solicitors/guidance/improper-client-account-banking-facility/ |
| S7 | SRA Glossary | https://www.sra.org.uk/solicitors/standards-regulations/glossary/ |
| S8 | SQE1 FLK2 specification (from Sept 2026) | https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-flk2-(from-september-2026).pdf |
| S9 | SQE1 Assessment Specification (from 1 Sept 2026) | https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-assessment-specification-(from-1-september-2026).pdf |
| S10 | GOV.UK — VAT rates | https://www.gov.uk/vat-rates |
| S11 | GOV.UK — VAT costs or disbursements | https://www.gov.uk/guidance/vat-costs-or-disbursements-passed-to-customers |
| S12 | HMRC VTAXPER46000 — solicitors | https://www.gov.uk/hmrc-internal-manuals/vat-taxable-person/vtaxper46000 |
| S13 | HMRC VATTOS8530 — client accounts | https://www.gov.uk/hmrc-internal-manuals/vat-time-of-supply/vattos8530 |
| S14 | SRA consultation annex — 2011 → 2019 mapping | https://www.sra.org.uk/globalassets/documents/sra/consultations/accounts-rules-annexes.pdf |
| S15 | SRA — Interest rates and the client account (2024) | https://www.sra.org.uk/sra/news/sra-update-126-interest-rates/ |

**Display rule.** For a rule, show the rule number and S1. For a rate, show the rate and S10 (VAT) or the scenario policy plus S1 rule 7 (interest). For a threshold, show the threshold and S1/S4. For a scenario assumption, show a “Scenario assumption” badge and the rule that permits the arrangement. Never show a number that has no source.

---

## 11. Implementation order

A build can be split without re-reading the Rules:

1. **Model + postings.** Implement §4 types, the balanced-posting invariant, the ledger/cash book projections, and the trial balance. Test with the three scenarios’ journals.
2. **Scenario 1.** Seed no-client-account state, implement rule 2.1 classification, R01/R02/R10/R11/R12/R15, and the Q0001 option renderer. This proves the client/third-party distinction.
3. **Scenario 2.** Add bills, agency/principal disbursements, VAT, transfer, reduction/refund, R04/R07/R20/R21/R22. This proves the billing engine.
4. **Scenario 3.** Add preset wrong entry, correction, breach lifecycle, interest policy/calculation, R01/R09/R17/R22, and the audit trail. This proves remediation and interest.
5. **Reconciliation + period end.** Add R16/R18/R19 and the five-weekly/6-month/6-year checks. These are panels, not transaction types.
6. **Question mode.** Read-only question loader, answer hiding, study/exam toggle, answer reveal, expected-ledger diff.
7. **Hardening.** Network interception test, storage test, accessibility test, source-link test, no-deletion test, reset isolation test.

---

*End of design document. This is an independent study tool design, not SRA material. Re-verify S1, S8 and S9 before build.*








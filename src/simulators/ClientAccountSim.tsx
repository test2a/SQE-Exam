import { useMemo, useState } from 'react'
import { simulatorQuestion } from '../lib/simulatorQuestions'
import { requestedScene } from '../lib/simulatorLinks'
import './clientAccount.css'

const RULE_URL = 'https://www.sra.org.uk/solicitors/standards-regulations/accounts-rules/'
const VAT_URL = 'https://www.gov.uk/vat-rates'
const CHECKED = 'checked 5 December 2026'
const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })

type Pence = number
type Side = 'debit' | 'credit'
type BankId = 'client' | 'business'
type Column = 'client' | 'business'
type BasisCode = '2.1(a)' | '2.1(b)' | '2.1(c)' | '2.1(d)'
type BasisChoice = BasisCode | 'firm'
type EntryType = 'receipt' | 'payment' | 'client-to-business' | 'business-to-client' | 'client-to-client' | 'bill'
type OfficeId = 'opening' | 'profit-costs' | 'vat-input' | 'vat-output' | 'suspense'

interface AccountRef {
  type: 'bank' | 'client-ledger' | 'office-ledger'
  bankAccountId?: BankId
  ledgerId?: string
  column?: Column
  officeId?: OfficeId
}

interface Posting {
  id: string
  txId: string
  date: string
  narrative: string
  account: AccountRef
  side: Side
  amount: Pence
}

interface TxMeta {
  kind: EntryType | 'opening'
  bankId?: BankId
  ledgerId?: string
  toLedgerId?: string
  basis?: BasisChoice
  purpose?: string
  instructionRef?: string
  authorisedBy?: string
  authorisedAt?: string
  billId?: string
  delivered?: boolean
}

interface Tx {
  id: string
  date: string
  narrative: string
  postings: Posting[]
  meta: TxMeta
}

interface Setup {
  firmName: string
  clientName: string
  clientBank: string
  clientBranch: string
  clientBranchType: 'branch' | 'head-office'
  clientSort: string
  clientNumber: string
  businessName: string
  businessBank: string
}

interface ClientLedger {
  id: string
  kind: 'client' | 'stakeholder'
  name: string
  matter: string
}

interface BillRecord {
  id: string
  number: string
  date: string
  ledgerId: string
  net: Pence
  vat: Pence
  total: Pence
  delivered: boolean
}

interface SimState {
  setup: Setup
  ledgers: ClientLedger[]
  bills: BillRecord[]
  postings: Posting[]
  transactions: Tx[]
  openingClient: Pence
  openingBusiness: Pence
  counter: number
}

interface Draft {
  date: string
  amount: string
  narrative: string
  ledgerId: string
  toLedgerId: string
  bankId: BankId
  basis: BasisChoice | ''
  payee: string
  purpose: string
  instructionRef: string
  authorisedBy: string
  authorisedAt: string
  billId: string
  billNumber: string
  billNet: string
  delivered: boolean
}

interface Expected {
  ledgers: Record<string, { client: Pence; business: Pence }>
  bank: Record<BankId, Pence>
  office: Record<OfficeId, Pence>
}

interface ScenarioDef {
  id: string
  title: string
  area: string
  minutes: number
  facts: string
  setup: Setup
  ledgers: ClientLedger[]
  openingClient?: Array<{ ledgerId: string; amount: Pence }>
  openingBusiness: Pence
  tasks: Array<{ id: string; label: string }>
  questionId?: string
  expected?: Expected
  expectedNote?: string
}

interface CheckResult {
  id: string
  group: string
  rule: string
  label: string
  status: 'pass' | 'fail' | 'na'
  severity: 'breach' | 'warning' | 'none'
  message: string
}

interface Built {
  tx: Tx
  postings: Posting[]
  bill?: BillRecord
}

const BASE_SETUP: Setup = {
  firmName: 'Example Firm LLP',
  clientName: 'Example Firm LLP Client Account',
  clientBank: 'Example Bank',
  clientBranch: 'Bristol Branch',
  clientBranchType: 'branch',
  clientSort: '12-34-56',
  clientNumber: '**** 7890',
  businessName: 'Example Firm LLP Business Account',
  businessBank: 'Example Bank',
}

const SCENARIOS: ScenarioDef[] = [
  {
    id: 'q0001',
    title: 'Fees and stakeholder money',
    area: 'Divorce and financial settlement',
    minutes: 15,
    facts:
      'Divorce and financial settlement. The firm has no client account and holds no other client money. The question sets out the two payments the firm receives on Monday. Post each one to the right ledger, check the client account details, then answer the question.',
    setup: BASE_SETUP,
    ledgers: [
      { id: 'cl-client', kind: 'client', name: 'Client', matter: 'Divorce and financial settlement' },
      { id: 'cl-brother', kind: 'stakeholder', name: 'Brother', matter: 'Financial settlement — stakeholder' },
    ],
    openingBusiness: 1000000,
    tasks: [
      { id: 'open-account', label: 'Open a client account meeting rules 3.1 and 3.2' },
      { id: 'post-fees', label: 'Post the client’s £3,000 to her client ledger' },
      { id: 'post-stakeholder', label: 'Post the brother’s £175 to a stakeholder ledger' },
      { id: 'answer', label: 'Answer the question' },
    ],
    questionId: 'flk2-solicitors-accounts-0001',
    expected: {
      ledgers: {
        'cl-client': { client: 300000, business: 0 },
        'cl-brother': { client: 17500, business: 0 },
      },
      bank: { client: 317500, business: 1000000 },
      office: { opening: -1000000, 'profit-costs': 0, 'vat-input': 0, 'vat-output': 0, suspense: 0 },
    },
    expectedNote:
      'Worked result: client bank £3,175.00 = £3,000.00 held on the client’s ledger + £175.00 held on the brother’s stakeholder ledger. Opening business cash is £10,000.00; the client bank starts at zero.',
  },
  {
    id: 'q0008',
    title: 'Interest on client money',
    area: 'Wills and administration of estates — probate',
    minutes: 15,
    facts:
      'Probate. The firm holds £40,000 for the estate of Mr J Cole for 90 days under a written interest policy of 2% a year on money held for more than 30 days. Post the sale proceeds into the client account, post the interest due on the estate’s ledger, then answer the question. The 2% rate and the 30-day trigger are the firm’s written policy under rules 7.1 and 7.2, not SRA rates.',
    setup: BASE_SETUP,
    ledgers: [
      { id: 'cl-estate', kind: 'client', name: 'Estate of Mr J Cole', matter: 'Probate — sale of the deceased’s flat' },
    ],
    openingBusiness: 1000000,
    tasks: [
      { id: 'post-receipt-estate', label: 'Post the £40,000 sale proceeds into the client account' },
      { id: 'post-interest', label: 'Post £197.26 interest to the estate ledger' },
      { id: 'answer', label: 'Answer the question' },
    ],
    questionId: 'flk2-solicitors-accounts-0008',
    expected: {
      ledgers: {
        'cl-estate': { client: 4019726, business: 0 },
      },
      bank: { client: 4019726, business: 1000000 },
      office: { opening: -1000000, 'profit-costs': 0, 'vat-input': 0, 'vat-output': 0, suspense: 0 },
    },
    expectedNote:
      'Worked result: client bank £40,197.26 = £40,000.00 capital + £197.26 interest on the estate’s ledger. Interest is £40,000 × 2% × 90/365 = £800 × 90/365 = £197.26 (half-up to the penny). This simulator has no separate interest transaction type, so the interest journal (Dr client cash, Cr client ledger — client side) is posted as a client-account receipt; the interest check (R09) stays not applicable.',
  },
  {
    id: 'q0009',
    title: 'Shortfall between two clients',
    area: 'Property law and practice — two client matters',
    minutes: 18,
    facts:
      'Two client matters. £5,000 is held for Client A’s purchase and £9,000 for Client B’s divorce. A bill of £7,200 has been delivered to Client A, whose matter has not completed. Post the bill, then post the transfer the cashier made, and read rule 5.3.',
    setup: BASE_SETUP,
    ledgers: [
      { id: 'cl-a', kind: 'client', name: 'Client A', matter: 'Purchase — money held on account' },
      { id: 'cl-b', kind: 'client', name: 'Client B', matter: 'Divorce' },
    ],
    openingClient: [
      { ledgerId: 'cl-a', amount: 500000 },
      { ledgerId: 'cl-b', amount: 900000 },
    ],
    openingBusiness: 1000000,
    tasks: [
      { id: 'post-bill', label: 'Deliver a bill to Client A for £6,000 plus VAT of £1,200' },
      { id: 'post-transfer', label: 'Transfer £7,200 from Client A to the business account' },
      { id: 'answer', label: 'Answer the question' },
    ],
    questionId: 'flk2-solicitors-accounts-0009',
    expected: {
      ledgers: {
        'cl-a': { client: -220000, business: 0 },
        'cl-b': { client: 900000, business: 0 },
      },
      bank: { client: 680000, business: 1720000 },
      office: { opening: -1000000, 'profit-costs': -600000, 'vat-input': 0, 'vat-output': -120000, suspense: 0 },
    },
    expectedNote:
      'Worked result after the bill and the £7,200.00 transfer: Client A’s client side is £5,000.00 − £7,200.00 = −£2,200.00 (a £2,200.00 debit), Client B is untouched at £9,000.00, and the client bank falls from £14,000.00 to £6,800.00. That £2,200.00 is the rule 5.3 shortfall taken from Client B’s money.',
  },
  {
    id: 'q0007',
    title: 'Mixed payment',
    area: 'Property law and practice — conveyancing',
    minutes: 15,
    facts:
      'Conveyancing. One cheque for £6,000 covers a bill delivered last week and an advance for a court fee the firm will pay. The clerk has paid the whole cheque into the business account. Post the receipt as the clerk did, then read rules 4.1 and 4.2 in the rules panel.',
    setup: BASE_SETUP,
    ledgers: [
      { id: 'cl-client', kind: 'client', name: 'Client', matter: 'Conveyancing' },
    ],
    openingBusiness: 1000000,
    tasks: [
      { id: 'post-receipt-mixed', label: 'Post the £6,000 cheque into the business account as the clerk did' },
      { id: 'answer', label: 'Answer the question' },
    ],
    questionId: 'flk2-solicitors-accounts-0007',
    expected: {
      ledgers: {
        'cl-client': { client: 600000, business: 0 },
      },
      bank: { client: 0, business: 1600000 },
      office: { opening: -1000000, 'profit-costs': 0, 'vat-input': 0, 'vat-output': 0, suspense: 0 },
    },
    expectedNote:
      'Worked result of reproducing the clerk’s entry, including the breach: the whole £6,000.00 is classified as client money under rule 2.1(a) and paid into the business account, so the client ledger shows £6,000.00 on the client side while the client bank holds £0.00 and the business bank rises from £10,000.00 to £16,000.00. Rules 4.1 and 4.2 fail. The correct treatment is a split receipt: £3,500.00 to the business account and £2,500.00 to the client account.',
  },
  {
    id: 'free',
    title: 'Free practice',
    area: 'Create your own receipts, payments, bills and transfers',
    minutes: 20,
    facts:
      'A blank practice set with one client ledger and one stakeholder ledger. Classify every receipt under rule 2.1 (or as the firm’s own money), post balanced journals, deliver a bill with VAT at 20%, and practise both directions of transfer. Try a deliberate breach afterwards: the rules panel explains what went wrong and why.',
    setup: BASE_SETUP,
    ledgers: [
      { id: 'cl-practice', kind: 'client', name: 'Practice Client', matter: 'Practice matter' },
      { id: 'cl-third', kind: 'stakeholder', name: 'Third party', matter: 'Practice stakeholder' },
    ],
    openingBusiness: 1000000,
    tasks: [
      { id: 'post-receipt', label: 'Post a receipt and classify the money' },
      { id: 'deliver-bill', label: 'Deliver a bill with VAT at 20%' },
      { id: 'bill-transfer', label: 'Transfer a delivered bill from client to business' },
      { id: 'see-rule', label: 'Post a breaching entry and read the rules panel' },
    ],
  },
]

function formatPence(pence: Pence): string {
  return GBP.format(pence / 100)
}

function parseMoney(raw: string): Pence | null {
  const cleaned = raw.replace(/[£,\s]/g, '')
  if (!/^\d+(?:\.\d{0,2})?$/.test(cleaned)) return null
  const [pounds, pencePart = ''] = cleaned.split('.')
  const value = Number(pounds) * 100 + Number((pencePart + '00').slice(0, 2))
  return Number.isSafeInteger(value) ? value : null
}

function vat20(net: Pence): Pence {
  return Math.floor((net * 2000 + 5000) / 10000)
}

function sideText(balance: Pence, positive: 'debit' | 'credit'): string {
  if (balance === 0) return formatPence(0)
  const positiveNow = balance > 0
  const side = positiveNow === (positive === 'debit') ? 'Dr' : 'Cr'
  return `${side} ${formatPence(Math.abs(balance))}`
}

function txCode(n: number): string {
  return `tx-${String(n).padStart(4, '0')}`
}

function createState(scenario: ScenarioDef): SimState {
  const postings: Posting[] = []
  const opening: Tx = {
    id: txCode(1),
    date: '2026-12-04',
    narrative: 'Opening balances',
    postings,
    meta: { kind: 'opening' },
  }
  if (scenario.openingBusiness > 0) {
    postings.push(
      { id: 'p-0001-1', txId: opening.id, date: opening.date, narrative: opening.narrative, account: { type: 'bank', bankAccountId: 'business' }, side: 'debit', amount: scenario.openingBusiness },
      { id: 'p-0001-2', txId: opening.id, date: opening.date, narrative: opening.narrative, account: { type: 'office-ledger', officeId: 'opening' }, side: 'credit', amount: scenario.openingBusiness },
    )
  }
  let openingClient = 0
  for (const [index, balance] of (scenario.openingClient ?? []).entries()) {
    if (balance.amount <= 0) continue
    openingClient += balance.amount
    postings.push(
      { id: `p-0001-l${index + 1}-1`, txId: opening.id, date: opening.date, narrative: opening.narrative, account: { type: 'bank', bankAccountId: 'client' }, side: 'debit', amount: balance.amount },
      { id: `p-0001-l${index + 1}-2`, txId: opening.id, date: opening.date, narrative: opening.narrative, account: { type: 'client-ledger', ledgerId: balance.ledgerId, column: 'client' }, side: 'credit', amount: balance.amount },
    )
  }
  return {
    setup: { ...scenario.setup },
    ledgers: scenario.ledgers.map((ledger) => ({ ...ledger })),
    bills: [],
    postings,
    transactions: [opening],
    openingClient,
    openingBusiness: scenario.openingBusiness,
    counter: 2,
  }
}

function defaultDraft(scenario: ScenarioDef): Draft {
  return {
    date: '2026-12-07',
    amount: '',
    narrative: '',
    ledgerId: scenario.ledgers[0]?.id ?? '',
    toLedgerId: scenario.ledgers[1]?.id ?? scenario.ledgers[0]?.id ?? '',
    bankId: 'client',
    basis: '',
    payee: '',
    purpose: '',
    instructionRef: '',
    authorisedBy: '',
    authorisedAt: '',
    billId: '',
    billNumber: 'INV-1001',
    billNet: '',
    delivered: true,
  }
}

function sortedTransactions(state: SimState): Tx[] {
  return [...state.transactions].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

function txAmount(tx: Tx): Pence {
  return tx.postings.filter((p) => p.side === 'debit').reduce((sum, p) => sum + p.amount, 0)
}

function postingTotal(posting: Posting): Pence {
  return posting.amount
}

function ledgerBalance(state: SimState, ledgerId: string, column: Column): Pence {
  let balance = 0
  for (const posting of state.postings) {
    const account = posting.account
    if (account.type !== 'client-ledger' || account.ledgerId !== ledgerId || account.column !== column) continue
    if (column === 'client') balance += posting.side === 'credit' ? postingTotal(posting) : -postingTotal(posting)
    else balance += posting.side === 'debit' ? postingTotal(posting) : -postingTotal(posting)
  }
  return balance
}

function bankBalance(state: SimState, bankId: BankId): Pence {
  let balance = 0
  for (const posting of state.postings) {
    if (posting.account.type !== 'bank' || posting.account.bankAccountId !== bankId) continue
    balance += posting.side === 'debit' ? posting.amount : -posting.amount
  }
  return balance
}

function everClientDebit(state: SimState, ledgerId: string): boolean {
  let balance = 0
  for (const posting of state.postings) {
    const account = posting.account
    if (account.type !== 'client-ledger' || account.ledgerId !== ledgerId || account.column !== 'client') continue
    balance += posting.side === 'credit' ? posting.amount : -posting.amount
    if (balance < 0) return true
  }
  return false
}

function clientShortfall(state: SimState, ledgerId: string): Pence {
  let balance = 0
  let lowest = 0
  for (const posting of state.postings) {
    const account = posting.account
    if (account.type !== 'client-ledger' || account.ledgerId !== ledgerId || account.column !== 'client') continue
    balance += posting.side === 'credit' ? posting.amount : -posting.amount
    if (balance < lowest) lowest = balance
  }
  return -lowest
}

interface LedgerRow {
  id: string
  date: string
  details: string
  clientDr: Pence
  clientCr: Pence
  clientBalance: Pence
  businessDr: Pence
  businessCr: Pence
  businessBalance: Pence
}

function ledgerRows(state: SimState, ledgerId: string): LedgerRow[] {
  const rows: LedgerRow[] = []
  let clientBalance = 0
  let businessBalance = 0
  for (const tx of sortedTransactions(state)) {
    const postings = tx.postings.filter((p) => p.account.type === 'client-ledger' && p.account.ledgerId === ledgerId)
    if (postings.length === 0) continue
    let clientDr = 0
    let clientCr = 0
    let businessDr = 0
    let businessCr = 0
    for (const posting of postings) {
      if (posting.account.column === 'client') {
        if (posting.side === 'debit') clientDr += posting.amount
        else clientCr += posting.amount
      } else {
        if (posting.side === 'debit') businessDr += posting.amount
        else businessCr += posting.amount
      }
    }
    clientBalance += clientCr - clientDr
    businessBalance += businessDr - businessCr
    rows.push({ id: tx.id, date: tx.date, details: tx.narrative, clientDr, clientCr, clientBalance, businessDr, businessCr, businessBalance })
  }
  return rows
}

interface CashRow {
  id: string
  date: string
  details: string
  debit: Pence
  credit: Pence
  balance: Pence
}

function cashRows(state: SimState, bankId: BankId): CashRow[] {
  const rows: CashRow[] = []
  let balance = 0
  for (const tx of sortedTransactions(state)) {
    const postings = tx.postings.filter((p) => p.account.type === 'bank' && p.account.bankAccountId === bankId)
    if (postings.length === 0) continue
    const debit = postings.filter((p) => p.side === 'debit').reduce((sum, p) => sum + p.amount, 0)
    const credit = postings.filter((p) => p.side === 'credit').reduce((sum, p) => sum + p.amount, 0)
    balance += debit - credit
    rows.push({ id: tx.id, date: tx.date, details: tx.narrative, debit, credit, balance })
  }
  return rows
}

function officeRows(state: SimState, officeId: OfficeId): CashRow[] {
  const rows: CashRow[] = []
  let balance = 0
  for (const tx of sortedTransactions(state)) {
    const postings = tx.postings.filter((p) => p.account.type === 'office-ledger' && p.account.officeId === officeId)
    if (postings.length === 0) continue
    const debit = postings.filter((p) => p.side === 'debit').reduce((sum, p) => sum + p.amount, 0)
    const credit = postings.filter((p) => p.side === 'credit').reduce((sum, p) => sum + p.amount, 0)
    balance += debit - credit
    rows.push({ id: tx.id, date: tx.date, details: tx.narrative, debit, credit, balance })
  }
  return rows
}

function bankName(state: SimState, bankId: BankId): string {
  return bankId === 'client' ? state.setup.clientName : state.setup.businessName
}

function accountLabel(state: SimState, account: AccountRef): string {
  if (account.type === 'bank') return bankName(state, account.bankAccountId ?? 'client')
  if (account.type === 'office-ledger') {
    const names: Record<OfficeId, string> = {
      opening: 'Opening balances (office)',
      'profit-costs': 'Profit costs (office)',
      'vat-input': 'VAT input (office)',
      'vat-output': 'VAT output (office)',
      suspense: 'Suspense (office)',
    }
    return names[account.officeId ?? 'suspense']
  }
  const ledger = state.ledgers.find((item) => item.id === account.ledgerId)
  return `${ledger?.name ?? 'Client'} — ${account.column === 'client' ? 'client' : 'business'} side`
}

function buildEntry(type: EntryType, draft: Draft, state: SimState, id: string): { ok: true; built: Built } | { ok: false; error: string } {
  const date = draft.date
  if (!date) return { ok: false, error: 'Enter the date of the entry.' }
  const amount = type === 'bill' ? parseMoney(draft.billNet) : parseMoney(draft.amount)
  if (amount === null || amount <= 0) return { ok: false, error: 'Enter a positive amount in pounds, for example 3,000.00.' }
  const narrative = draft.narrative.trim() || (type === 'bill' ? `Bill ${draft.billNumber || ''}`.trim() : 'Entry')
  const ledger = state.ledgers.find((item) => item.id === draft.ledgerId)
  const toLedger = state.ledgers.find((item) => item.id === draft.toLedgerId)
  const postings: Posting[] = []
  const push = (account: AccountRef, side: Side, value: Pence) => {
    postings.push({ id: `p-${id}-${postings.length + 1}`, txId: id, date, narrative, account, side, amount: value })
  }

  if (type === 'receipt') {
    if (!draft.basis) return { ok: false, error: 'Classify the money: rule 2.1(a), (b), (c) or (d), or the firm’s own money.' }
    if (draft.basis !== 'firm' && !ledger) return { ok: false, error: 'Choose the client or stakeholder ledger for this client money.' }
    if (draft.basis === 'firm') {
      push({ type: 'bank', bankAccountId: draft.bankId }, 'debit', amount)
      push({ type: 'office-ledger', officeId: 'suspense' }, 'credit', amount)
    } else {
      push({ type: 'bank', bankAccountId: draft.bankId }, 'debit', amount)
      push({ type: 'client-ledger', ledgerId: ledger?.id, column: 'client' }, 'credit', amount)
    }
    return finish(type, date, narrative, postings, { kind: 'receipt', bankId: draft.bankId, ledgerId: ledger?.id, basis: draft.basis })
  }

  if (!ledger) return { ok: false, error: 'Choose a client or stakeholder ledger.' }

  if (type === 'payment') {
    if (draft.bankId === 'client') {
      push({ type: 'client-ledger', ledgerId: ledger.id, column: 'client' }, 'debit', amount)
      push({ type: 'bank', bankAccountId: 'client' }, 'credit', amount)
    } else {
      push({ type: 'client-ledger', ledgerId: ledger.id, column: 'business' }, 'debit', amount)
      push({ type: 'bank', bankAccountId: 'business' }, 'credit', amount)
    }
    return finish(type, date, narrative, postings, {
      kind: 'payment', bankId: draft.bankId, ledgerId: ledger.id, purpose: draft.purpose.trim(),
      instructionRef: draft.instructionRef.trim(), authorisedBy: draft.authorisedBy.trim(), authorisedAt: draft.authorisedAt,
    })
  }

  if (type === 'client-to-business') {
    push({ type: 'client-ledger', ledgerId: ledger.id, column: 'client' }, 'debit', amount)
    push({ type: 'bank', bankAccountId: 'client' }, 'credit', amount)
    push({ type: 'bank', bankAccountId: 'business' }, 'debit', amount)
    push({ type: 'client-ledger', ledgerId: ledger.id, column: 'business' }, 'credit', amount)
    return finish(type, date, narrative, postings, {
      kind: 'client-to-business', ledgerId: ledger.id, billId: draft.billId, instructionRef: draft.instructionRef.trim(),
      authorisedBy: draft.authorisedBy.trim(), authorisedAt: draft.authorisedAt,
    })
  }

  if (type === 'business-to-client') {
    push({ type: 'client-ledger', ledgerId: ledger.id, column: 'business' }, 'debit', amount)
    push({ type: 'bank', bankAccountId: 'client' }, 'debit', amount)
    push({ type: 'bank', bankAccountId: 'business' }, 'credit', amount)
    push({ type: 'client-ledger', ledgerId: ledger.id, column: 'client' }, 'credit', amount)
    return finish(type, date, narrative, postings, {
      kind: 'business-to-client', ledgerId: ledger.id, purpose: draft.purpose.trim(),
      instructionRef: draft.instructionRef.trim(), authorisedBy: draft.authorisedBy.trim(), authorisedAt: draft.authorisedAt,
    })
  }

  if (type === 'client-to-client') {
    if (!toLedger) return { ok: false, error: 'Choose the receiving client or stakeholder ledger.' }
    if (toLedger.id === ledger.id) return { ok: false, error: 'Choose two different ledgers for a client-to-client transfer.' }
    push({ type: 'client-ledger', ledgerId: ledger.id, column: 'client' }, 'debit', amount)
    push({ type: 'client-ledger', ledgerId: toLedger.id, column: 'client' }, 'credit', amount)
    return finish(type, date, narrative, postings, {
      kind: 'client-to-client', ledgerId: ledger.id, toLedgerId: toLedger.id,
      purpose: draft.purpose.trim(), instructionRef: draft.instructionRef.trim(),
    })
  }

  const vat = vat20(amount)
  push({ type: 'client-ledger', ledgerId: ledger.id, column: 'business' }, 'debit', amount + vat)
  push({ type: 'office-ledger', officeId: 'profit-costs' }, 'credit', amount)
  if (vat > 0) push({ type: 'office-ledger', officeId: 'vat-output' }, 'credit', vat)
  const bill: BillRecord = {
    id: `bill-${id}`, number: draft.billNumber.trim() || `INV-${id}`, date, ledgerId: ledger.id,
    net: amount, vat, total: amount + vat, delivered: draft.delivered,
  }
  return finish(type, date, narrative, postings, { kind: 'bill', ledgerId: ledger.id, billId: bill.id, delivered: draft.delivered }, bill)
}

function finish(type: EntryType, date: string, narrative: string, postings: Posting[], meta: TxMeta, bill?: BillRecord): { ok: true; built: Built } | { ok: false; error: string } {
  const debit = postings.filter((p) => p.side === 'debit').reduce((sum, p) => sum + p.amount, 0)
  const credit = postings.filter((p) => p.side === 'credit').reduce((sum, p) => sum + p.amount, 0)
  if (postings.length === 0 || postings.some((p) => !Number.isSafeInteger(p.amount) || p.amount <= 0)) {
    return { ok: false, error: 'Every posting must be a positive whole number of pence.' }
  }
  if (debit !== credit) {
    return { ok: false, error: `This entry would not balance: debits ${formatPence(debit)} and credits ${formatPence(credit)}. It has not been posted.` }
  }
  const tx: Tx = { id: postings[0].txId, date, narrative, postings, meta: { ...meta, kind: type } }
  return { ok: true, built: { tx, postings, bill } }
}

function evaluate(state: SimState): CheckResult[] {
  const out: CheckResult[] = []
  const add = (id: string, group: string, rule: string, label: string, status: CheckResult['status'], severity: CheckResult['severity'], message: string) => {
    out.push({ id, group, rule, label, status, severity, message })
  }
  const txs = state.transactions.filter((tx) => tx.meta.kind !== 'opening')
  const clientBank = bankBalance(state, 'client')
  const creditTotal = state.ledgers.reduce((sum, ledger) => sum + Math.max(0, ledgerBalance(state, ledger.id, 'client')), 0)
  const moneyReceipts = txs.filter((tx) => tx.meta.kind === 'receipt' && tx.meta.basis && tx.meta.basis !== 'firm')
  const badReceipts = moneyReceipts.filter((tx) => tx.meta.bankId === 'business')
  const firmIntoClient = txs.filter((tx) => tx.meta.kind === 'receipt' && tx.meta.basis === 'firm' && tx.meta.bankId === 'client')
  const withdrawals = txs.filter((tx) => (tx.meta.kind === 'payment' && tx.meta.bankId === 'client') || tx.meta.kind === 'client-to-business' || tx.meta.kind === 'client-to-client')
  const transfersOut = txs.filter((tx) => tx.meta.kind === 'client-to-business')
  const overdrawn = state.ledgers.filter((ledger) => everClientDebit(state, ledger.id))
  const businessCredits = state.ledgers.filter((ledger) => ledgerBalance(state, ledger.id, 'business') < 0)

  add('R01', 'Client money', '4.1, 2.3', 'Client money held in the business account',
    badReceipts.length ? 'fail' : 'pass', badReceipts.length ? 'breach' : 'none',
    badReceipts.length
      ? `${badReceipts.length} receipt(s) of client money were posted to the business account. Rule 4.1 requires client money to be kept separate from the firm’s money, and rule 2.3 requires prompt payment into a client account. Transfer it to the client account.`
      : 'No client money has been posted to the business account.')

  add('R02', 'Client money', '2.2', 'Rule 2.2 no-client-account exemption',
    'na', 'none',
    'No rule 2.2 exemption has been claimed. The exemption is available only where the only client money is fees or unpaid disbursements within rule 2.1(d), the disbursements are the firm’s liability, the firm does not maintain a client account for any other reason, and the client was told in advance where and how the money would be held.')

  add('R03', 'Client money', '4.1, 4.2', 'Separation of client and firm money',
    badReceipts.length || firmIntoClient.length ? 'fail' : 'pass',
    badReceipts.length || firmIntoClient.length ? 'breach' : 'none',
    badReceipts.length || firmIntoClient.length
      ? 'This account holds both client money and the firm’s money. Rule 4.1 requires separation. If one payment mixed the two, rule 4.2 requires prompt allocation to the correct client and business accounts. Split the receipt.'
      : 'Client money and the firm’s money are kept in separate bank accounts.')

  add('R10', 'Client money', '2.3', 'Prompt payment into a client account',
    badReceipts.length ? 'fail' : 'pass', badReceipts.length ? 'warning' : 'none',
    badReceipts.length
      ? 'Client money was received but has not reached a client account. Rule 2.3 requires prompt payment. The Rules do not define “promptly”; this simulator uses a one-banking-day teaching assumption. If the money never reaches a client account, treat it as a breach.'
      : 'Every client money receipt has been paid into the client account on the day of receipt, within the one-banking-day teaching assumption.')

  const stakeholderReceipts = txs.filter((tx) => tx.meta.kind === 'receipt' && tx.meta.basis === '2.1(b)')
  const badStakeholder = stakeholderReceipts.filter((tx) => {
    const ledger = state.ledgers.find((item) => item.id === tx.meta.ledgerId)
    return tx.meta.bankId !== 'client' || ledger?.kind !== 'stakeholder'
  })
  add('R11', 'Client money', '2.1(b), 2.3', 'Third-party and stakeholder money',
    stakeholderReceipts.length === 0 ? 'na' : badStakeholder.length ? 'fail' : 'pass',
    badStakeholder.length ? 'breach' : 'none',
    stakeholderReceipts.length === 0
      ? 'No stakeholder, agent or to-sender’s-order receipt has been posted.'
      : badStakeholder.length
        ? 'A 2.1(b) receipt is not on a stakeholder ledger in the client account. Rule 2.1(b) makes this third-party money client money when held in relation to regulated services, and rule 2.3 requires prompt payment into a client account unless a 2.3 exception applies.'
        : 'Third-party money is recorded on a stakeholder ledger and paid into the client account under rules 2.1(b) and 2.3.')

  add('R13', 'Client money', '3.3', 'No banking facility for clients',
    firmIntoClient.length ? 'fail' : 'pass', firmIntoClient.length ? 'breach' : 'none',
    firmIntoClient.length
      ? 'The firm’s own money was paid into the client account. A client account must not be used to provide banking facilities. Payments in, transfers and withdrawals must be in respect of regulated services delivered by the firm (rule 3.3).'
      : 'Client account entries are linked to the client or matter and the regulated service.')

  add('R14', 'Client money', '2.4', 'Money available on demand',
    'na', 'none',
    'No notice, term or time-deposit placement has been made. Client money must be available on demand unless a written alternative arrangement is agreed with the client or third party (rule 2.4).')

  const r04Problems: string[] = []
  for (const transfer of transfersOut) {
    const bill = state.bills.find((item) => item.id === transfer.meta.billId)
    if (!bill) {
      r04Problems.push(`${transfer.narrative} has no linked bill`)
      continue
    }
    if (!bill.delivered) r04Problems.push(`${bill.number} was not delivered before the transfer`)
    const linked = transfersOut.filter((item) => item.meta.billId === bill.id).reduce((sum, item) => sum + txAmount(item), 0)
    if (linked > bill.total) r04Problems.push(`transfers for ${bill.number} total ${formatPence(linked)}, more than the bill total of ${formatPence(bill.total)}`)
  }
  add('R04', 'Withdrawals and costs', '4.3', 'Bill or written notification before a costs transfer',
    r04Problems.length ? 'fail' : 'pass', r04Problems.length ? 'breach' : 'none',
    r04Problems.length
      ? `You are using client money to pay the firm’s costs. Rule 4.3 requires a bill or other written notification of the costs before the transfer, and the payment must be for the specific sum in that bill and covered by the money held for this client. ${r04Problems.join('; ')}. Deliver the bill first, then transfer only that sum.`
      : transfersOut.length
        ? 'Every client-to-business transfer is linked to a delivered bill and does not exceed that bill.'
        : 'No client-to-business costs transfer has been posted.')

  const unexplained = withdrawals.filter((tx) => !tx.meta.purpose && !tx.meta.instructionRef && !tx.meta.billId)
  add('R05', 'Withdrawals and costs', '5.1', 'Purpose, instruction or authority for a withdrawal',
    unexplained.length ? 'fail' : 'pass', unexplained.length ? 'breach' : 'none',
    unexplained.length
      ? `${unexplained.length} withdrawal(s) from the client account have no recorded purpose, client instruction, bill or SRA authority. Rule 5.1 permits withdrawal only for the purpose for which the money is held, on the client’s or third party’s instructions, or on SRA authorisation or in prescribed circumstances.`
      : 'Every client-account withdrawal has a recorded purpose, client instruction, bill or authority.')

  const unauthorised = withdrawals.filter((tx) => !tx.meta.authorisedBy || !tx.meta.authorisedAt)
  add('R06', 'Withdrawals and costs', '5.2', 'Authorisation and supervision of withdrawals',
    unauthorised.length ? 'fail' : 'pass', unauthorised.length ? 'warning' : 'none',
    unauthorised.length
      ? 'Rule 5.2 requires every withdrawal from a client account to be appropriately authorised and supervised. Record who authorised this payment and when.'
      : 'Every client-account withdrawal has an authoriser and time recorded.')

  const shortLedger = overdrawn[0]
  const shortfall = shortLedger ? clientShortfall(state, shortLedger.id) : 0
  add('R07', 'Withdrawals and costs', '5.3', 'Sufficient funds held for that client',
    shortLedger || clientBank < 0 ? 'fail' : 'pass', shortLedger || clientBank < 0 ? 'breach' : 'none',
    shortLedger
      ? `There is not enough money held for ${shortLedger.name}: the client side is ${formatPence(shortfall)} short. Rule 5.3 prohibits withdrawing more than is held for that specific client or third party. Pay from the business account and bill the client, ask the client to top up, or reduce the payment.`
      : clientBank < 0
        ? 'The client bank account is overdrawn. Rule 5.3 prohibits using one client’s money for another. Replace the shortfall immediately under rule 6.1.'
        : 'Every client ledger has enough money for the withdrawals posted and the client bank account is not overdrawn.')

  add('R08', 'Interest and residual', '2.5, 5.1(c)', 'Residual balances returned promptly',
    'pass', 'none',
    'No closed matter with a residual balance has been identified. Rule 2.5 requires client money to be returned promptly once there is no longer a proper reason to hold it. A residual of £500 or less may go to charity only in the prescribed circumstances; over £500 needs SRA authority.')

  add('R09', 'Interest and residual', '7.1, 7.2', 'Fair sum of interest on client money',
    'na', 'none',
    'This simulator does not calculate or check interest. Rule 7.1 requires a fair sum of interest on client money held, and rule 7.2 permits a different written arrangement only with sufficient information for informed consent. Any rate or holding period shown in a scenario is a firm or scenario assumption, not an SRA rate.')

  const name = state.setup.clientName.trim()
  const nameOk = name.toLowerCase().includes(state.setup.firmName.trim().toLowerCase()) && /(^|\s)client(\s|$)/i.test(name)
  const branchOk = state.setup.clientBranch.trim().length > 0 && (state.setup.clientBranchType === 'branch' || state.setup.clientBranchType === 'head-office')
  add('R12', 'Records, accounts and reconciliation', '3.1, 3.2', 'Client account name and bank branch',
    nameOk && branchOk ? 'pass' : 'fail', nameOk && branchOk ? 'none' : 'breach',
    nameOk && branchOk
      ? 'The client account name includes the firm’s name and the word “client”, and the account is at a branch or head office of a bank in England and Wales.'
      : 'A client account must be at a branch or head office of a bank or building society in England and Wales (rule 3.1), and its name must include the firm’s name and the word “client” (rule 3.2). Correct the account details before using it.')

  const recordsOk = state.ledgers.every((ledger) => ledger.name.trim().length > 0 && ledger.matter.trim().length > 0)
  add('R15', 'Records, accounts and reconciliation', '8.1, 8.4', 'Client ledgers, cash book and central bills record',
    recordsOk ? 'pass' : 'fail', recordsOk ? 'none' : 'warning',
    recordsOk
      ? 'Every client ledger identifies the client or third party and the matter. Client money is on the client side, and non-client money and bills are on the business side. The cash book shows a running total and bills are in the central record.'
      : 'A client ledger is missing the client name or matter description. Rule 8.1(a) requires both. Complete the missing record.')

  const difference = clientBank - creditTotal
  add('R16', 'Records, accounts and reconciliation', '8.2, 8.3', 'Five-weekly reconciliation of statement, cash book and ledgers',
    difference === 0 ? 'pass' : 'fail', difference === 0 ? 'none' : 'warning',
    difference === 0
      ? 'The client cash book agrees with the total of the client ledger credit balances. Rule 8.3 requires this reconciliation at least every five weeks, signed off by the COFA or a manager.'
      : `The client bank and ledger totals differ by ${formatPence(Math.abs(difference))}. Rule 8.3 requires the statement balance, cash book balance and client ledger total to be reconciled at least every five weeks and signed off by the COFA or a manager. Investigate and resolve the difference before sign-off.`)

  const coverShortfall = creditTotal - clientBank
  add('R23', 'Records, accounts and reconciliation', '5.3, 8.3', 'Client bank covers all client ledger balances',
    clientBank < 0 || clientBank < creditTotal ? 'fail' : 'pass',
    clientBank < 0 || clientBank < creditTotal ? 'breach' : 'none',
    clientBank < 0 || clientBank < creditTotal
      ? `The client bank account is overdrawn, or holds ${formatPence(coverShortfall)} less than the total client ledger credit balances. Rule 5.3 prohibits using one client’s money for another. Investigate and replace the shortfall immediately under rule 6.1.`
      : 'The client bank balance covers the total of the client ledger credit balances.')

  add('R18', 'Breach and period end', '12.1, 12.2', 'Accountant’s report at period end',
    'na', 'none',
    'No accounting period end is modelled here. If the firm held client money in an accounting period, rule 12.1 requires an accountant’s report within six months of the period end. The rule 12.2 exemption applies only within its stated limits.')

  add('R19', 'Breach and period end', '13.1', 'Secure storage and six-year retention',
    'pass', 'none',
    'Every posted transaction remains in the audit trail. Accounting records must be stored securely and retained for at least six years (rule 13.1). This simulator never deletes a posted transaction.')

  const billProblems = state.bills.filter((bill) => bill.total !== bill.net + bill.vat || bill.vat !== vat20(bill.net))
  add('R20', 'Tax', 'HMRC VAT', 'Bill totals and VAT at 20%',
    state.bills.length === 0 ? 'na' : billProblems.length ? 'fail' : 'pass',
    billProblems.length ? 'warning' : 'none',
    state.bills.length === 0
      ? 'No bill has been delivered yet. VAT is a tax check, not an SRA Accounts Rule.'
      : billProblems.length
        ? 'A bill does not add up, or VAT is not 20% of its net profit costs. This is a tax error, not a breach of the SRA Accounts Rules. Correct the bill.'
        : 'Every bill’s net profit costs, VAT at 20% and total agree. The standard VAT rate is 20% from 4 January 2011, and this is a tax check, not an SRA breach.')

  add('R21', 'Bill changes', '4.3(c), 2.5', 'Bill reductions and refunds',
    'na', 'none',
    'No bill reduction has been posted. If a delivered bill is reduced after payment, reverse the profit costs and VAT, credit the client’s business side, and refund the difference promptly under rule 2.5.')

  add('R22', 'Bill changes', '2.5, 4.1', 'Business-side credit balance',
    businessCredits.length ? 'fail' : 'pass', businessCredits.length ? 'warning' : 'none',
    businessCredits.length
      ? `The client has a credit balance on the business side of ${businessCredits[0].name}. That money is client money. It must be refunded or transferred to the client account promptly (rule 2.5), not retained in the business account.`
      : 'No client ledger has a credit balance on the business side.')

  const openBreaches = out.filter((check) => check.status === 'fail' && check.severity === 'breach')
  add('R17', 'Breach and period end', '6.1', 'Breaches corrected promptly on discovery',
    openBreaches.length ? 'fail' : 'pass', openBreaches.length ? 'breach' : 'none',
    openBreaches.length
      ? `A breach is open (${openBreaches.map((check) => check.id).join(', ')}). Rule 6.1 requires you to correct it promptly upon discovery; money improperly withheld or withdrawn must be paid back or replaced immediately. A correction is a new entry, not a deletion.`
      : 'No open breach requires correction.')

  return out
}

const ENTRY_TYPES: Array<{ id: EntryType; label: string }> = [
  { id: 'receipt', label: 'Receipt' },
  { id: 'payment', label: 'Payment' },
  { id: 'client-to-business', label: 'Client to business' },
  { id: 'business-to-client', label: 'Business to client' },
  { id: 'client-to-client', label: 'Client to client' },
  { id: 'bill', label: 'Bill' },
]

const OFFICE_NAMES: Record<OfficeId, string> = {
  opening: 'Opening balances',
  'profit-costs': 'Profit costs',
  'vat-input': 'VAT input',
  'vat-output': 'VAT output',
  suspense: 'Suspense',
}

const OFFICE_IDS: OfficeId[] = ['profit-costs', 'vat-input', 'vat-output', 'suspense', 'opening']

export function ClientAccountSim() {
  const [scenarioId, setScenarioId] = useState(() => {
    const asked = requestedScene(SCENARIOS.map((item) => item.id))
    return asked ?? SCENARIOS[0].id
  })
  const scenario = SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0]
  const [state, setState] = useState<SimState>(() => createState(scenario))
  const [draft, setDraft] = useState<Draft>(() => defaultDraft(scenario))
  const [entryType, setEntryType] = useState<EntryType>('receipt')
  const [answerChoice, setAnswerChoice] = useState('')
  const [answerChecked, setAnswerChecked] = useState(false)
  const [ruleFilter, setRuleFilter] = useState<'all' | 'attention'>('all')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [pendingPost, setPendingPost] = useState<{ built: Built; fails: CheckResult[] } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const checks = useMemo(() => evaluate(state), [state])
  const preview = useMemo(() => buildEntry(entryType, draft, state, 'preview'), [entryType, draft, state])
  const question = simulatorQuestion(scenario.questionId)
  const fails = checks.filter((check) => check.status === 'fail')
  const breaches = fails.filter((check) => check.severity === 'breach')
  const warnings = fails.filter((check) => check.severity === 'warning')

  function setSetup<K extends keyof Setup>(key: K, value: Setup[K]) {
    setState((current) => ({ ...current, setup: { ...current.setup, [key]: value } }))
  }

  function patchDraft(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }))
    setFormError('')
    setPendingPost(null)
  }

  function loadScenario(id: string) {
    const target = SCENARIOS.find((item) => item.id === id) ?? SCENARIOS[0]
    setScenarioId(target.id)
    setState(createState(target))
    setDraft(defaultDraft(target))
    setEntryType('receipt')
    setAnswerChoice('')
    setAnswerChecked(false)
    setRuleFilter('all')
    setMessage(`Loaded “${target.title}”.`)
    setFormError('')
    setPendingPost(null)
    setConfirmReset(false)
  }

  function commit(built: Built) {
    setState((current) => ({
      ...current,
      transactions: [...current.transactions, built.tx],
      postings: [...current.postings, ...built.postings],
      bills: built.bill ? [...current.bills, built.bill] : current.bills,
      counter: current.counter + 1,
    }))
    setPendingPost(null)
    setFormError('')
    setMessage(`Posted “${built.tx.narrative}” on ${built.tx.date}.`)
    setDraft((current) => ({ ...current, amount: '', billNet: '', narrative: '' }))
  }

  function submit() {
    const attempt = buildEntry(entryType, draft, state, txCode(state.counter))
    if (!attempt.ok) {
      setFormError(attempt.error)
      return
    }
    const hypothetical: SimState = {
      ...state,
      transactions: [...state.transactions, attempt.built.tx],
      postings: [...state.postings, ...attempt.built.postings],
      bills: attempt.built.bill ? [...state.bills, attempt.built.bill] : state.bills,
    }
    const nextChecks = evaluate(hypothetical)
    const newFails = nextChecks.filter(
      (check) => check.status === 'fail' && check.id !== 'R17' && !checks.some((base) => base.id === check.id && base.status === 'fail'),
    )
    if (newFails.length > 0) {
      setPendingPost({ built: attempt.built, fails: newFails })
      return
    }
    commit(attempt.built)
  }

  function taskDone(id: string): boolean {
    const receiptTo = (ledgerId: string, amount: Pence) =>
      state.transactions.some((tx) => tx.meta.kind === 'receipt' && tx.meta.ledgerId === ledgerId && txAmount(tx) === amount)
    if (id === 'answer') return answerChecked
    if (id === 'open-account') return checks.find((check) => check.id === 'R12')?.status === 'pass'
    if (id === 'post-fees') return receiptTo('cl-client', 300000)
    if (id === 'post-stakeholder') return receiptTo('cl-brother', 17500)
    if (id === 'post-receipt-estate') return receiptTo('cl-estate', 4000000)
    if (id === 'post-interest') return receiptTo('cl-estate', 19726)
    if (id === 'post-bill') return state.bills.some((bill) => bill.ledgerId === 'cl-a' && bill.total === 720000 && bill.delivered)
    if (id === 'post-transfer') return state.transactions.some((tx) => tx.meta.kind === 'client-to-business' && tx.meta.ledgerId === 'cl-a' && txAmount(tx) === 720000)
    if (id === 'post-receipt-mixed') return state.transactions.some((tx) => tx.meta.kind === 'receipt' && tx.meta.bankId === 'business' && txAmount(tx) === 600000)
    if (id === 'post-receipt') return state.transactions.some((tx) => tx.meta.kind === 'receipt')
    if (id === 'deliver-bill') return state.bills.some((bill) => bill.delivered)
    if (id === 'bill-transfer') return state.transactions.some((tx) => tx.meta.kind === 'client-to-business')
    if (id === 'see-rule') return fails.length > 0
    return false
  }

  const filteredChecks = ruleFilter === 'attention' ? checks.filter((check) => check.status === 'fail') : checks
  const ruleGroups = [...new Set(filteredChecks.map((check) => check.group))]
  const trialDebit = state.postings.filter((posting) => posting.side === 'debit').reduce((sum, posting) => sum + posting.amount, 0)
  const trialCredit = state.postings.filter((posting) => posting.side === 'credit').reduce((sum, posting) => sum + posting.amount, 0)
  const clientBalances = state.ledgers.map((ledger) => ({ ledger, client: ledgerBalance(state, ledger.id, 'client'), business: ledgerBalance(state, ledger.id, 'business') }))
  const clientCreditTotal = clientBalances.reduce((sum, row) => sum + Math.max(0, row.client), 0)
  const clientBank = bankBalance(state, 'client')
  const netPreview = parseMoney(draft.billNet)
  const vatPreview = netPreview === null ? 0 : vat20(netPreview)
  const officeFlat = OFFICE_IDS.flatMap((id) => officeRows(state, id).map((row) => ({ ...row, account: OFFICE_NAMES[id] })))


  const setupField = (key: Exclude<keyof Setup, 'clientBranchType'>, label: string) => (
    <label className="sim-field">
      <span>{label}</span>
      <input value={state.setup[key]} onChange={(event) => setSetup(key, event.target.value)} />
    </label>
  )

  return (
    <div className="ca-root">
      <header className="sim-card ca-head">
        <div>
          <p className="ca-eyebrow">SRA Accounts Rules 2019 · FLK2</p>
          <h2>Client account simulator</h2>
          <p className="sim-note">Independent study tool. Not SRA material. Figures are fictional.</p>
        </div>
        <div className="ca-head-meta">
          <label className="sim-field ca-inline">
            <span>Scenario</span>
            <select value={scenarioId} onChange={(event) => loadScenario(event.target.value)}>
              {SCENARIOS.map((item) => (
                <option key={item.id} value={item.id}>{item.title}</option>
              ))}
            </select>
          </label>
          <span>
            Law as at 5 December 2026 ·{' '}
            <a href={RULE_URL} target="_blank" rel="noopener noreferrer">SRA Accounts Rules 2019</a> · {CHECKED}
          </span>
          <button type="button" className="sim-button" onClick={() => setConfirmReset(true)}>Reset</button>
        </div>
      </header>

      {confirmReset && (
        <div className="ca-confirm" role="alert">
          <strong>Reset this attempt?</strong> This discards your entries and returns to the opening balances. It is not a correction. The scenario stays selected.
          <div className="sim-actions">
            <button type="button" className="sim-button primary" onClick={() => { loadScenario(scenarioId); setMessage('Attempt reset. Opening balances restored.') }}>Reset anyway</button>
            <button type="button" className="sim-button" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        </div>
      )}

      <section className="sim-card">
        <h2>Firm and bank accounts</h2>
        <p className="sim-note">
          Rule 3.1: the client account must be at a branch or head office of a bank or building society in England and Wales. Rule 3.2: its name must include the firm’s name and the word “client”.{' '}
          <a href={RULE_URL} target="_blank" rel="noopener noreferrer">SRA Accounts Rules 2019</a> · {CHECKED}.
        </p>
        <div className="ca-setup-grid">
          {setupField('firmName', 'Authorised body / firm name')}
          {setupField('clientName', 'Client account name')}
          {setupField('clientBank', 'Client account bank or building society')}
          {setupField('clientBranch', 'Client account branch')}
          <label className="sim-field">
            <span>Client account branch type</span>
            <select value={state.setup.clientBranchType} onChange={(event) => setSetup('clientBranchType', event.target.value as Setup['clientBranchType'])}>
              <option value="branch">Branch</option>
              <option value="head-office">Head office</option>
            </select>
          </label>
          {setupField('clientSort', 'Sort code (masked)')}
          {setupField('clientNumber', 'Account number (masked)')}
          {setupField('businessName', 'Business account name')}
          {setupField('businessBank', 'Business account bank')}
        </div>
        <div className="ca-setup-line">
          <span className={`sim-badge ${checks.find((check) => check.id === 'R12')?.status === 'pass' ? 'good' : 'bad'}`}>
            Rule 3.1 {checks.find((check) => check.id === 'R12')?.status === 'pass' ? 'met' : 'not met'}
          </span>
          <span className={`sim-badge ${checks.find((check) => check.id === 'R12')?.status === 'pass' ? 'good' : 'bad'}`}>
            Rule 3.2 {checks.find((check) => check.id === 'R12')?.status === 'pass' ? 'met' : 'not met'}
          </span>
          <span className="sim-cite">Branch country fixed at England and Wales. <a href={RULE_URL} target="_blank" rel="noopener noreferrer">Rule 3.1 and 3.2 source</a> · {CHECKED}.</span>
        </div>
      </section>

      <div className="ca-layout">
        <section className="sim-card ca-stack">
          <div>
            <span className="sim-badge">{scenario.area}</span>{' '}
            <span className="sim-badge">{scenario.minutes} min</span>
            <h2>{scenario.title}</h2>
            <p className="ca-scenario-facts">{scenario.facts}</p>
          </div>
          <div>
            <h3>Tasks</h3>
            <ul className="ca-tasks">
              {scenario.tasks.map((task) => (
                <li key={task.id} className={taskDone(task.id) ? 'ca-task-done' : ''}>
                  <span aria-hidden="true">{taskDone(task.id) ? '✓' : '○'}</span> {task.label}
                  <span className="sim-cite"> {taskDone(task.id) ? 'done' : 'not yet'}</span>
                </li>
              ))}
            </ul>
          </div>
          {question && (
            <div className="ca-question">
              <h3>Question</h3>
              <p className="ca-qmeta">
                <span className={`sim-badge ${question.verified ? 'good' : 'warn'}`}>
                  {question.verified ? 'From the verified bank' : 'In review — not yet in the question bank'}
                </span>
                <span>{question.id} · law as at {question.lawAsOf}</span>
              </p>
              <p className="ca-question-stem">{question.stem}</p>
              <fieldset className="ca-choice">
                <legend className="sim-note">Choose one option. The key and reasoning stay hidden until you check your answer.</legend>
                {question.options.map((option) => (
                  <label key={option.key}>
                    <input
                      type="radio"
                      name={`answer-${scenario.id}`}
                      checked={answerChoice === option.key}
                      onChange={() => setAnswerChoice(option.key)}
                      disabled={answerChecked}
                    />
                    <span><strong>{option.key}.</strong> {option.text}</span>
                  </label>
                ))}
              </fieldset>
              {!answerChecked ? (
                <button type="button" className="sim-button primary" disabled={!answerChoice} onClick={() => setAnswerChecked(true)}>Check answer</button>
              ) : (
                <div className="ca-answer" aria-live="polite">
                  <p><strong>{answerChoice === question.answer ? 'Correct.' : `Not quite. The approved answer is ${question.answer}.`}</strong></p>
                  <p>{question.reasoning}</p>
                  {Object.entries(question.whyWrong).map(([key, text]) => (
                    <p key={key}><strong>Why {key} is wrong:</strong> {text}</p>
                  ))}
                </div>
              )}
            </div>
          )}
          {scenario.questionId && !question && (
            <p className="sim-note">The question for this scenario is not in this build. Run the data build and reload.</p>
          )}
          {scenario.expected && (
            <details className="ca-expected">
              <summary>Expected ledgers and comparison</summary>
              <p className="sim-note">{scenario.expectedNote ?? 'Expected result for the worked answer. Opening business cash is £10,000.00; the client bank starts at whatever the scenario holds.'}</p>
              <div className="sim-scroll">
                <table className="sim-table">
                  <thead><tr><th>Item</th><th className="num">Expected</th><th className="num">Current</th><th>Result</th></tr></thead>
                  <tbody>
                    {Object.entries(scenario.expected.ledgers).map(([id, expected]) => {
                      const ledger = state.ledgers.find((item) => item.id === id)
                      const client = ledgerBalance(state, id, 'client')
                      const business = ledgerBalance(state, id, 'business')
                      const match = client === expected.client && business === expected.business
                      return (
                        <tr key={id}>
                          <td>{ledger?.name ?? id} (client / business)</td>
                          <td className="num">{sideText(expected.client, 'credit')} / {sideText(expected.business, 'debit')}</td>
                          <td className="num">{sideText(client, 'credit')} / {sideText(business, 'debit')}</td>
                          <td><span className={`sim-badge ${match ? 'good' : 'warn'}`}>{match ? 'Match' : 'Not yet'}</span></td>
                        </tr>
                      )
                    })}
                    <tr>
                      <td>Client bank / business bank</td>
                      <td className="num">{formatPence(scenario.expected.bank.client)} / {formatPence(scenario.expected.bank.business)}</td>
                      <td className="num">{formatPence(bankBalance(state, 'client'))} / {formatPence(bankBalance(state, 'business'))}</td>
                      <td><span className={`sim-badge ${bankBalance(state, 'client') === scenario.expected.bank.client && bankBalance(state, 'business') === scenario.expected.bank.business ? 'good' : 'warn'}`}>{bankBalance(state, 'client') === scenario.expected.bank.client && bankBalance(state, 'business') === scenario.expected.bank.business ? 'Match' : 'Not yet'}</span></td>
                    </tr>
                    <tr>
                      <td>Client ledger credit total</td>
                      <td className="num">{formatPence(clientCreditTotal)}</td>
                      <td className="num">{formatPence(clientCreditTotal)}</td>
                      <td><span className="sim-badge good">Shown live</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </section>

        <section className="sim-card ca-stack">
          <div>
            <h2>Entry</h2>
            <p className="sim-note">Every entry is a balanced journal. Classify the money yourself; the simulator does not infer it. Money is stored in integer pence.</p>
            <p className="sim-note ca-seg-gloss">
              Receipt puts client money in; Payment takes client money out; Client to business moves
              the firm’s own fees out of the client account; Business to client moves office money in;
              Client to client moves money between two clients; Bill records a delivered bill.
            </p>
            <div className="ca-seg" role="group" aria-label="Entry type">
              {ENTRY_TYPES.map((item) => (
                <button key={item.id} type="button" aria-pressed={entryType === item.id}
                  title={item.label}
                  onClick={() => { setEntryType(item.id); setPendingPost(null); setFormError('') }}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="ca-form-grid">
            <label className="sim-field">
              <span>Date</span>
              <input type="date" value={draft.date} onChange={(event) => patchDraft({ date: event.target.value })} />
            </label>
            {entryType === 'bill' ? (
              <label className="sim-field">
                <span>Bill number</span>
                <input value={draft.billNumber} onChange={(event) => patchDraft({ billNumber: event.target.value })} />
              </label>
            ) : (
              <label className="sim-field">
                <span>Amount (£)</span>
                <input inputMode="decimal" placeholder="3,000.00" value={draft.amount} onChange={(event) => patchDraft({ amount: event.target.value })} />
              </label>
            )}
            <label className="sim-field ca-wide">
              <span>Details / narrative</span>
              <input value={draft.narrative} placeholder="Advance against future costs" onChange={(event) => patchDraft({ narrative: event.target.value })} />
            </label>

            {entryType === 'receipt' && (
              <>
                <fieldset className="ca-choice ca-wide">
                  <legend>Why is the money held? (rule 2.1)</legend>
                  {[
                    ['2.1(a)', 'Rule 2.1(a) — regulated services delivered by the firm to a client'],
                    ['2.1(b)', 'Rule 2.1(b) — third party money: stakeholder, agent or to the sender’s order'],
                    ['2.1(c)', 'Rule 2.1(c) — trustee or holder of a specified office or appointment'],
                    ['2.1(d)', 'Rule 2.1(d) — fees or unpaid disbursements received before a bill'],
                    ['firm', 'The firm’s own money — not client money'],
                  ].map(([value, label]) => (
                    <label key={value}>
                      <input type="radio" name="basis" checked={draft.basis === value} onChange={() => patchDraft({ basis: value as BasisChoice })} />
                      <span>{label}</span>
                    </label>
                  ))}
                </fieldset>
                {draft.basis !== 'firm' && (
                  <label className="sim-field ca-wide">
                    <span>Client / stakeholder ledger</span>
                    <select value={draft.ledgerId} onChange={(event) => patchDraft({ ledgerId: event.target.value })}>
                      {state.ledgers.map((ledger) => (
                        <option key={ledger.id} value={ledger.id}>{ledger.name} — {ledger.matter} ({ledger.kind})</option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="sim-field">
                  <span>Paid into</span>
                  <select value={draft.bankId} onChange={(event) => patchDraft({ bankId: event.target.value as BankId })}>
                    <option value="client">Client account</option>
                    <option value="business">Business account</option>
                  </select>
                </label>
                <label className="sim-field">
                  <span>Payer</span>
                  <input value={draft.payee} placeholder="Client, brother, supplier" onChange={(event) => patchDraft({ payee: event.target.value })} />
                </label>
              </>
            )}

            {entryType !== 'receipt' && (
              <label className="sim-field ca-wide">
                <span>Client / matter ledger</span>
                <select value={draft.ledgerId} onChange={(event) => patchDraft({ ledgerId: event.target.value })}>
                  {state.ledgers.map((ledger) => (
                    <option key={ledger.id} value={ledger.id}>{ledger.name} — {ledger.matter} ({ledger.kind})</option>
                  ))}
                </select>
              </label>
            )}

            {entryType === 'payment' && (
              <>
                <label className="sim-field">
                  <span>Paid from</span>
                  <select value={draft.bankId} onChange={(event) => patchDraft({ bankId: event.target.value as BankId })}>
                    <option value="client">Client account</option>
                    <option value="business">Business account</option>
                  </select>
                </label>
                <label className="sim-field">
                  <span>Payee</span>
                  <input value={draft.payee} placeholder="HM Land Registry, court, supplier" onChange={(event) => patchDraft({ payee: event.target.value })} />
                </label>
                <label className="sim-field ca-wide">
                  <span>Purpose (rule 5.1)</span>
                  <input value={draft.purpose} placeholder="Court fee on the client’s behalf" onChange={(event) => patchDraft({ purpose: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Client instruction reference</span>
                  <input value={draft.instructionRef} placeholder="Email of 5 December" onChange={(event) => patchDraft({ instructionRef: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorised by (rule 5.2)</span>
                  <input value={draft.authorisedBy} placeholder="Supervising solicitor" onChange={(event) => patchDraft({ authorisedBy: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorisation time</span>
                  <input type="datetime-local" value={draft.authorisedAt} onChange={(event) => patchDraft({ authorisedAt: event.target.value })} />
                </label>
              </>
            )}

            {entryType === 'client-to-business' && (
              <>
                <label className="sim-field ca-wide">
                  <span>Delivered bill (rule 4.3)</span>
                  <select value={draft.billId} onChange={(event) => patchDraft({ billId: event.target.value })}>
                    <option value="">No bill — this will breach rule 4.3</option>
                    {state.bills.filter((bill) => bill.delivered).map((bill) => (
                      <option key={bill.id} value={bill.id}>{bill.number} — {formatPence(bill.total)}</option>
                    ))}
                  </select>
                </label>
                <label className="sim-field">
                  <span>Client instruction reference</span>
                  <input value={draft.instructionRef} placeholder="Authority to pay the bill" onChange={(event) => patchDraft({ instructionRef: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorised by (rule 5.2)</span>
                  <input value={draft.authorisedBy} placeholder="Supervising solicitor" onChange={(event) => patchDraft({ authorisedBy: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorisation time</span>
                  <input type="datetime-local" value={draft.authorisedAt} onChange={(event) => patchDraft({ authorisedAt: event.target.value })} />
                </label>
              </>
            )}

            {(entryType === 'business-to-client' || entryType === 'client-to-client') && (
              <>
                {entryType === 'business-to-client' && (
                  <label className="sim-field ca-wide">
                    <span>Purpose (refund or firm money paid in)</span>
                    <input value={draft.purpose} placeholder="Refund of an overpayment" onChange={(event) => patchDraft({ purpose: event.target.value })} />
                  </label>
                )}
                {entryType === 'client-to-client' && (
                  <label className="sim-field">
                    <span>Transfer to</span>
                    <select value={draft.toLedgerId} onChange={(event) => patchDraft({ toLedgerId: event.target.value })}>
                      {state.ledgers.map((ledger) => (
                        <option key={ledger.id} value={ledger.id}>{ledger.name} — {ledger.matter}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="sim-field">
                  <span>Client instruction reference</span>
                  <input value={draft.instructionRef} placeholder="Written instruction to transfer" onChange={(event) => patchDraft({ instructionRef: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorised by (rule 5.2)</span>
                  <input value={draft.authorisedBy} placeholder="Supervising solicitor" onChange={(event) => patchDraft({ authorisedBy: event.target.value })} />
                </label>
                <label className="sim-field">
                  <span>Authorisation time</span>
                  <input type="datetime-local" value={draft.authorisedAt} onChange={(event) => patchDraft({ authorisedAt: event.target.value })} />
                </label>
              </>
            )}

            {entryType === 'bill' && (
              <>
                <label className="sim-field">
                  <span>Profit costs, net (£)</span>
                  <input inputMode="decimal" placeholder="1,200.00" value={draft.billNet} onChange={(event) => patchDraft({ billNet: event.target.value })} />
                </label>
                <div className="sim-field">
                  <span>VAT at 20%</span>
                  <strong className="sim-figure">{formatPence(vatPreview)}</strong>
                  <span className="sim-cite">Standard rate 20% from 4 January 2011. <a href={VAT_URL} target="_blank" rel="noopener noreferrer">GOV.UK VAT rates</a> · {CHECKED}.</span>
                </div>
                <label className="ca-check ca-wide">
                  <input type="checkbox" checked={draft.delivered} onChange={(event) => patchDraft({ delivered: event.target.checked })} />
                  <span>Bill is delivered to the client (required before a costs transfer under rule 4.3)</span>
                </label>
              </>
            )}
          </div>

          <div>
            <h3>Preview postings</h3>
            {preview.ok ? (
              <>
                <div className="sim-scroll">
                  <table className="sim-table">
                    <thead><tr><th>Account</th><th className="num">Dr</th><th className="num">Cr</th></tr></thead>
                    <tbody>
                      {preview.built.postings.map((posting) => (
                        <tr key={posting.id}>
                          <td>{accountLabel(state, posting.account)}</td>
                          <td className="num">{posting.side === 'debit' ? formatPence(posting.amount) : ''}</td>
                          <td className="num">{posting.side === 'credit' ? formatPence(posting.amount) : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="sim-note"><span className="sim-badge good">Debits = Credits</span> The journal balances.</p>
                {preview.built.bill && <p className="sim-note">Bill total {formatPence(preview.built.bill.total)} = net {formatPence(preview.built.bill.net)} + VAT {formatPence(preview.built.bill.vat)}.</p>}
              </>
            ) : (
              <p className="sim-note">{preview.error}</p>
            )}
          </div>

          {pendingPost && (
            <div className="ca-confirm" role="alert">
              <strong>This will breach a rule.</strong> {pendingPost.fails.map((check) => `${check.id} (rule ${check.rule}): ${check.label}`).join('; ')}. You may post it anyway, because seeing the breach and correcting it is the point.
              <p className="sim-note">{pendingPost.fails[0].message}</p>
              <div className="sim-actions">
                <button type="button" className="sim-button primary" onClick={() => commit(pendingPost.built)}>Post anyway</button>
                <button type="button" className="sim-button" onClick={() => setPendingPost(null)}>Cancel</button>
              </div>
            </div>
          )}

          <div className="sim-actions">
            <button type="button" className="sim-button primary" disabled={!preview.ok} onClick={submit}>Post entry</button>
            <span className="sim-cite">Malformed or unbalanced entries are rejected. Breaching entries need confirmation.</span>
          </div>
          <p className="sim-note" aria-live="polite">{formError || message}</p>
        </section>


        <section className="sim-card ca-rules-card ca-stack">
          <div>
            <h2>Rules engine</h2>
            <p className="sim-note" aria-live="polite">
              {breaches.length === 0 && warnings.length === 0
                ? 'No check needs attention. All applicable checks pass.'
                : `${breaches.length} breach${breaches.length === 1 ? '' : 'es'} and ${warnings.length} warning${warnings.length === 1 ? '' : 's'} need attention.`}
            </p>
            <div className="ca-seg" role="group" aria-label="Filter rules">
              <button type="button" aria-pressed={ruleFilter === 'all'} onClick={() => setRuleFilter('all')}>All ({checks.length})</button>
              <button type="button" aria-pressed={ruleFilter === 'attention'} onClick={() => setRuleFilter('attention')}>Needs attention ({fails.length})</button>
            </div>
          </div>
          {ruleGroups.map((group) => (
            <div key={group}>
              <h3>{group}</h3>
              <ul className="ca-rules-list">
                {filteredChecks.filter((check) => check.group === group).map((check) => {
                  const tone = check.status === 'pass' ? 'good' : check.status === 'fail' ? (check.severity === 'warning' ? 'warn' : 'bad') : ''
                  const statusText = check.status === 'pass' ? 'Pass' : check.status === 'fail' ? (check.severity === 'warning' ? 'Fail — warning' : 'Fail — breach') : 'Not applicable'
                  return (
                    <li key={check.id} className="ca-rule" data-status={check.status} data-sev={check.severity}>
                      <div className="ca-rule-head">
                        <span className={`sim-badge ${tone}`}>{statusText}</span>
                        <strong>{check.id}</strong>
                        <a href={RULE_URL} target="_blank" rel="noopener noreferrer">rule {check.rule}</a>
                      </div>
                      <p className="ca-rule-label">{check.label}</p>
                      <p className="ca-rule-msg">{check.message}</p>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          {filteredChecks.length === 0 && <p className="sim-note">No check needs attention.</p>}
          <p className="sim-cite">Each rule number links to the SRA Accounts Rules 2019. Every rule, threshold and law date shown was {CHECKED}. The Rules contain rules 1 to 13; this panel uses 2019 numbering only.</p>
        </section>

      </div>

      <div className="sim-grid">
        <section className="sim-card">
          <h2>Client ledgers</h2>
          <p className="sim-note">The client side is client money: a credit balance means the firm owes the client. The business side is the firm’s money: a debit balance means the client owes the firm. The two sides are never netted.</p>
          {state.ledgers.map((ledger) => {
            const rows = ledgerRows(state, ledger.id)
            const clientDr = rows.reduce((sum, row) => sum + row.clientDr, 0)
            const clientCr = rows.reduce((sum, row) => sum + row.clientCr, 0)
            const businessDr = rows.reduce((sum, row) => sum + row.businessDr, 0)
            const businessCr = rows.reduce((sum, row) => sum + row.businessCr, 0)
            const clientBalance = ledgerBalance(state, ledger.id, 'client')
            const businessBalance = ledgerBalance(state, ledger.id, 'business')
            return (
              <div className="ca-ledger-block" key={ledger.id}>
                <div className="ca-ledger-head">
                  <strong>{ledger.name}</strong>
                  <span className="sim-note">{ledger.matter} · {ledger.kind === 'stakeholder' ? 'stakeholder ledger' : 'client ledger'}</span>
                  <span className="ca-balance">Client: {sideText(clientBalance, 'credit')} · Business: {sideText(businessBalance, 'debit')}</span>
                </div>
                <div className="sim-scroll">
                  <table className="sim-table">
                    <thead>
                      <tr>
                        <th>Date</th><th>Details</th><th className="num">Client Dr</th><th className="num">Client Cr</th><th className="num">Client balance</th>
                        <th className="num">Business Dr</th><th className="num">Business Cr</th><th className="num">Business balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr><td colSpan={8}>No entries yet.</td></tr>
                      ) : rows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.date}</td><td>{row.details}</td>
                          <td className="num">{row.clientDr ? formatPence(row.clientDr) : ''}</td>
                          <td className="num">{row.clientCr ? formatPence(row.clientCr) : ''}</td>
                          <td className={`num ca-balance ${row.clientBalance < 0 ? 'ca-warn-text' : ''}`}>{sideText(row.clientBalance, 'credit')}</td>
                          <td className="num">{row.businessDr ? formatPence(row.businessDr) : ''}</td>
                          <td className="num">{row.businessCr ? formatPence(row.businessCr) : ''}</td>
                          <td className={`num ca-balance ${row.businessBalance < 0 ? 'ca-warn-text' : ''}`}>{sideText(row.businessBalance, 'debit')}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th colSpan={2}>Totals</th><th className="num">{formatPence(clientDr)}</th><th className="num">{formatPence(clientCr)}</th>
                        <th className="num">{sideText(clientBalance, 'credit')}</th><th className="num">{formatPence(businessDr)}</th>
                        <th className="num">{formatPence(businessCr)}</th><th className="num">{sideText(businessBalance, 'debit')}</th>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )
          })}
        </section>

        <section className="sim-card ca-stack">
          <div>
            <h2>Cash book</h2>
            <p className="sim-note">The cash book records movements through each bank account with a running total (rule 8.1(c)). It is not the client ledger.</p>
            {(['client', 'business'] as BankId[]).map((bankId) => {
              const rows = cashRows(state, bankId)
              return (
                <div className="ca-ledger-block" key={bankId}>
                  <div className="ca-ledger-head">
                    <strong>{bankName(state, bankId)}</strong>
                    <span className="ca-balance">{sideText(bankBalance(state, bankId), 'debit')}</span>
                  </div>
                  <div className="sim-scroll">
                    <table className="sim-table">
                      <thead><tr><th>Date</th><th>Details</th><th className="num">Dr</th><th className="num">Cr</th><th className="num">Balance</th></tr></thead>
                      <tbody>
                        {rows.length === 0 ? <tr><td colSpan={5}>No entries yet.</td></tr> : rows.map((row) => (
                          <tr key={row.id}>
                            <td>{row.date}</td><td>{row.details}</td>
                            <td className="num">{row.debit ? formatPence(row.debit) : ''}</td>
                            <td className="num">{row.credit ? formatPence(row.credit) : ''}</td>
                            <td className={`num ca-balance ${row.balance < 0 ? 'ca-warn-text' : ''}`}>{sideText(row.balance, 'debit')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
          <div>
            <h2>Office / business ledgers</h2>
            <div className="sim-scroll">
              <table className="sim-table">
                <thead><tr><th>Office ledger</th><th>Date</th><th>Details</th><th className="num">Dr</th><th className="num">Cr</th><th className="num">Balance</th></tr></thead>
                <tbody>
                  {officeFlat.length === 0 ? <tr><td colSpan={6}>No entries yet.</td></tr> : officeFlat.map((row) => (
                    <tr key={`${row.account}-${row.id}`}>
                      <td>{row.account}</td><td>{row.date}</td><td>{row.details}</td>
                      <td className="num">{row.debit ? formatPence(row.debit) : ''}</td>
                      <td className="num">{row.credit ? formatPence(row.credit) : ''}</td>
                      <td className={`num ca-balance ${row.balance < 0 ? 'ca-warn-text' : ''}`}>{sideText(row.balance, 'debit')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      <div className="sim-grid">
        <section className="sim-card">
          <h2>Central bills record</h2>
          <p className="sim-note">Rule 8.4 requires a readily accessible central record of all bills or other written notifications of costs. VAT is shown at 20% with the GOV.UK source.</p>
          <div className="sim-scroll">
            <table className="sim-table">
              <thead><tr><th>Bill</th><th>Date</th><th>Ledger</th><th className="num">Net</th><th className="num">VAT</th><th className="num">Total</th><th>Delivered</th></tr></thead>
              <tbody>
                {state.bills.length === 0 ? <tr><td colSpan={7}>No bill has been delivered yet.</td></tr> : state.bills.map((bill) => {
                  const ledger = state.ledgers.find((item) => item.id === bill.ledgerId)
                  return (
                    <tr key={bill.id}>
                      <td>{bill.number}</td><td>{bill.date}</td><td>{ledger?.name ?? bill.ledgerId}</td>
                      <td className="num">{formatPence(bill.net)}</td><td className="num">{formatPence(bill.vat)}</td><td className="num">{formatPence(bill.total)}</td>
                      <td><span className={`sim-badge ${bill.delivered ? 'good' : 'warn'}`}>{bill.delivered ? 'Delivered' : 'Draft'}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="sim-cite">VAT standard rate 20% from 4 January 2011: <a href={VAT_URL} target="_blank" rel="noopener noreferrer">GOV.UK VAT rates</a> · {CHECKED}. A VAT error is a tax error, not a breach of the SRA Accounts Rules.</p>
        </section>

        <section className="sim-card">
          <h2>Reconciliation and trial balance</h2>
          <p className="sim-note">Rule 8.3 compares the bank statement balance, cash book balance and client ledger total at least every five weeks, signed by the COFA or a manager.</p>
          <div className="sim-scroll">
            <table className="sim-table">
              <thead><tr><th>Item</th><th className="num">Amount</th></tr></thead>
              <tbody>
                <tr><td>Client bank statement / cash book balance</td><td className="num">{formatPence(clientBank)}</td></tr>
                <tr><td>Client ledger credit balances (debit balances listed separately)</td><td className="num">{formatPence(clientCreditTotal)}</td></tr>
                <tr>
                  <td>Difference</td>
                  <td className={`num ${clientBank - clientCreditTotal === 0 ? '' : 'ca-warn-text'}`}>
                    {formatPence(clientBank - clientCreditTotal)} {clientBank - clientCreditTotal === 0 ? '' : '(investigate)'}
                  </td>
                </tr>
                <tr><td>Trial balance: total debits = total credits</td><td className="num">{formatPence(trialDebit)} = {formatPence(trialCredit)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="sim-note">
            <span className={`sim-badge ${trialDebit === trialCredit ? 'good' : 'bad'}`}>{trialDebit === trialCredit ? 'Trial balance balanced' : 'Trial balance does not balance'}</span>{' '}
            <span className={`sim-badge ${clientBank - clientCreditTotal === 0 ? 'good' : 'warn'}`}>{clientBank - clientCreditTotal === 0 ? 'Reconciliation agrees' : 'Difference to resolve'}</span>
          </p>
          <p className="sim-cite">Next five-weekly reconciliation: the simulator does not set a calendar date; rule 8.3 requires one at least every five weeks. <a href={RULE_URL} target="_blank" rel="noopener noreferrer">Rule 8.2 and 8.3 source</a> · {CHECKED}.</p>
          {clientBalances.some((row) => row.client < 0) && (
            <p className="sim-note ca-warn-text">Client-side debit balances are listed separately, not netted: {clientBalances.filter((row) => row.client < 0).map((row) => `${row.ledger.name} ${sideText(row.client, 'credit')}`).join('; ')}.</p>
          )}
        </section>
      </div>


    </div>
  )
}


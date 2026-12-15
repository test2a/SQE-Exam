import { useMemo, useState } from 'react'
import { simulatorQuestion, stepNotes } from '../lib/simulatorQuestions'
import { QuestionShell } from './components/QuestionShell'
import { requestedQuestion, requestedScene } from '../lib/simulatorLinks'
import './incomeTax.css'

type Pence = number
type IncomeType = 'non-savings' | 'savings' | 'dividend'
type Band = 'basic' | 'higher' | 'additional'
type NilKind = 'starting' | 'psa' | 'dividend'
type ScenarioId = 'blank' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f'
type FieldKey = keyof InputStrings

interface InputStrings {
  tradingProfit: string
  employment: string
  savings: string
  dividends: string
  pension: string
  giftAid: string
}

interface Inputs {
  tradingProfit: Pence
  employment: Pence
  savings: Pence
  dividends: Pence
  pension: Pence
  giftAid: Pence
}

interface Slice {
  band: Band
  incomeType: IncomeType
  from: Pence
  to: Pence
  amount: Pence
  rateBp: number
  tax: Pence
  nilKind?: NilKind
  nilLabel?: string
}

interface LedgerLine {
  id: string
  stage: string
  step: string
  label: string
  formula: string
  amount: Pence
  running: Pence
  kind: 'addition' | 'deduction' | 'subtotal' | 'allocation' | 'tax' | 'note'
  sourceIds: string[]
}

interface Calc {
  inputs: Inputs
  nonSavings: Pence
  savings: Pence
  dividends: Pence
  totalIncome: Pence
  reliefs: Pence
  netIncome: Pence
  grossGiftAid: Pence
  grossPension: Pence
  adjustedNetIncome: Pence
  paBeforeTaper: Pence
  paReduction: Pence
  personalAllowance: Pence
  taxableIncome: Pence
  basicRateLimit: Pence
  higherRateLimit: Pence
  nonSavingsTaxable: Pence
  savingsTaxable: Pence
  dividendsTaxable: Pence
  startingRateAvailable: Pence
  startingRateUsed: Pence
  psaAvailable: Pence
  psaUsed: Pence
  dividendAllowanceUsed: Pence
  slices: Slice[]
  incomeTax: Pence
  class1: Pence
  class2: Pence
  class4: Pence
  nic: Pence
  total: Pence
  effectiveBp: number
  warnings: Array<{ tone: 'warn' | 'info' | 'bad'; text: string }>
}

interface RateEntry {
  label: string
  value: number
  unit: 'pence' | 'basis-points'
  provision: string
  sourceIds: SourceId[]
  status: 'verified' | 'derived'
  note?: string
}

const CHECKED_ISO = '2026-12-05'
const CHECKED_LABEL = '5 December 2026'

const SOURCES = {
  S1: { label: 'GOV.UK, Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
  S2: { label: 'HMRC, Income Tax rates and allowances for current and previous years', url: 'https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past' },
  S3: { label: 'GOV.UK, Tax on dividends', url: 'https://www.gov.uk/tax-on-dividends' },
  S4: { label: 'GOV.UK, Tax on savings interest', url: 'https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free' },
  S5: { label: 'GOV.UK, Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
  S6: { label: 'HMRC, Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
  S7: { label: 'GOV.UK, National Insurance rates and categories', url: 'https://www.gov.uk/national-insurance-rates-letters' },
  S9: { label: 'HMRC, Personal Allowances: adjusted net income', url: 'https://www.gov.uk/guidance/adjusted-net-income' },
  S10: { label: 'GOV.UK, Tax on your private pension contributions', url: 'https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief' },
  S11: { label: 'GOV.UK, Tax relief when you donate to a charity', url: 'https://www.gov.uk/donating-to-charity/gift-aid' },
  S12: { label: 'Income Tax Act 2007, s 35', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/35' },
  S13: { label: 'Income Tax Act 2007, s 10', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/10' },
  S14: { label: 'Income Tax Act 2007, s 8', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/8' },
  S15: { label: 'Finance Act 2026, s 4', url: 'https://www.legislation.gov.uk/ukpga/2026/11/section/4' },
  S16: { label: 'Income Tax Act 2007, s 414', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/414' },
  S17: { label: 'Finance Act 2004, s 192', url: 'https://www.legislation.gov.uk/ukpga/2004/12/section/192' },
  S18: { label: 'Social Security Contributions and Benefits Act 1992, s 15', url: 'https://www.legislation.gov.uk/ukpga/1992/4/section/15' },
  S19: { label: 'The Social Security (Contributions) (Rates, Limits and Thresholds Amendments) Regulations 2026, reg 3', url: 'https://www.legislation.gov.uk/uksi/2026/231/regulation/3' },
  S20: { label: 'Income Tax Act 2007, s 12', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/12' },
  S22: { label: 'Income Tax Act 2007, s 12B', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/12B' },
  S23: { label: 'Income Tax Act 2007, s 16', url: 'https://www.legislation.gov.uk/ukpga/2007/3/section/16' },
} as const

type SourceId = keyof typeof SOURCES

const RATES = {
  personalAllowance: { label: 'Personal allowance', value: 12_570_00, unit: 'pence', provision: 'ITA 2007 s 35(1)', sourceIds: ['S12', 'S1', 'S2'], status: 'verified' },
  paTaperThreshold: { label: 'Personal allowance taper threshold', value: 100_000_00, unit: 'pence', provision: 'ITA 2007 s 35(2)', sourceIds: ['S12', 'S2'], status: 'verified' },
  basicRateLimit: { label: 'Basic rate limit', value: 37_700_00, unit: 'pence', provision: 'ITA 2007 s 10(5)', sourceIds: ['S13', 'S2'], status: 'verified' },
  higherRateLimit: { label: 'Higher rate limit', value: 125_140_00, unit: 'pence', provision: 'ITA 2007 s 10(5A): 2 × PA + £100,000', sourceIds: ['S13', 'S1', 'S2'], status: 'derived' },
  basicRate: { label: 'Basic rate', value: 2000, unit: 'basis-points', provision: 'ITA 2007 s 10(2)', sourceIds: ['S13', 'S2'], status: 'verified' },
  higherRate: { label: 'Higher rate', value: 4000, unit: 'basis-points', provision: 'ITA 2007 s 10(3)', sourceIds: ['S13', 'S2'], status: 'verified' },
  additionalRate: { label: 'Additional rate', value: 4500, unit: 'basis-points', provision: 'ITA 2007 s 10(3A)', sourceIds: ['S13', 'S2'], status: 'verified' },
  dividendAllowance: { label: 'Dividend allowance (0% slice)', value: 500_00, unit: 'pence', provision: 'ITA 2007 s 8(A1)', sourceIds: ['S2', 'S3'], status: 'verified' },
  dividendOrdinaryRate: { label: 'Dividend ordinary rate', value: 1075, unit: 'basis-points', provision: 'ITA 2007 s 8(1), as amended by FA 2026 s 4', sourceIds: ['S14', 'S15', 'S3'], status: 'verified' },
  dividendUpperRate: { label: 'Dividend upper rate', value: 3575, unit: 'basis-points', provision: 'ITA 2007 s 8(2), as amended by FA 2026 s 4', sourceIds: ['S14', 'S15', 'S3'], status: 'verified' },
  dividendAdditionalRate: { label: 'Dividend additional rate', value: 3935, unit: 'basis-points', provision: 'ITA 2007 s 8(3)', sourceIds: ['S14', 'S3'], status: 'verified' },
  savingsStartingRate: { label: 'Starting rate for savings', value: 0, unit: 'basis-points', provision: 'ITA 2007 s 12(1)', sourceIds: ['S20', 'S4'], status: 'verified' },
  savingsStartingRateLimit: { label: 'Starting rate limit for savings', value: 5_000_00, unit: 'pence', provision: 'ITA 2007 s 12(3)', sourceIds: ['S20', 'S4'], status: 'verified' },
  psaBasic: { label: 'Personal savings allowance: basic rate', value: 1_000_00, unit: 'pence', provision: 'ITA 2007 s 12B(4)', sourceIds: ['S22', 'S4'], status: 'verified' },
  psaHigher: { label: 'Personal savings allowance: higher rate', value: 500_00, unit: 'pence', provision: 'ITA 2007 s 12B(3)', sourceIds: ['S22', 'S4'], status: 'verified' },
  psaAdditional: { label: 'Personal savings allowance: additional rate', value: 0, unit: 'pence', provision: 'ITA 2007 s 12B(2)', sourceIds: ['S22', 'S4'], status: 'verified' },
  giftAidGrossUp: { label: 'Gift Aid / relief-at-source gross-up', value: 25, unit: 'basis-points', provision: 'ITA 2007 s 414(2); FA 2004 s 192(4)', sourceIds: ['S16', 'S11', 'S17', 'S10'], status: 'verified', note: 'Gross = net × 1.25. The extra 25p per £1 is the basic-rate relief claimed by the provider or charity.' },
  class1PrimaryThreshold: { label: 'Class 1 primary threshold (annual)', value: 12_570_00, unit: 'pence', provision: 'HMRC employer guidance 2026/27', sourceIds: ['S6'], status: 'verified' },
  class1UpperEarningsLimit: { label: 'Class 1 upper earnings limit (annual)', value: 50_270_00, unit: 'pence', provision: 'HMRC employer guidance 2026/27', sourceIds: ['S6'], status: 'verified' },
  class1MainRate: { label: 'Class 1 employee main rate', value: 800, unit: 'basis-points', provision: 'SSCBA 1992; HMRC rates', sourceIds: ['S7', 'S6'], status: 'verified' },
  class1UpperRate: { label: 'Class 1 employee upper rate', value: 200, unit: 'basis-points', provision: 'SSCBA 1992; HMRC rates', sourceIds: ['S7', 'S6'], status: 'verified' },
  class2SmallProfitsThreshold: { label: 'Class 2 small profits threshold', value: 7_105_00, unit: 'pence', provision: 'SSCBA 1992 s 11(4); SI 2026/231 reg 3(a)', sourceIds: ['S19', 'S5'], status: 'verified' },
  class2WeeklyRate: { label: 'Class 2 weekly rate (voluntary)', value: 3_65, unit: 'pence', provision: 'SSCBA 1992 s 11(6); SI 2026/231 reg 3(b)', sourceIds: ['S19', 'S5'], status: 'verified' },
  class4LowerProfitsLimit: { label: 'Class 4 lower profits limit', value: 12_570_00, unit: 'pence', provision: 'SSCBA 1992 s 15(3)(a)', sourceIds: ['S18', 'S5'], status: 'verified' },
  class4UpperProfitsLimit: { label: 'Class 4 upper profits limit', value: 50_270_00, unit: 'pence', provision: 'SSCBA 1992 s 15(3)(b)', sourceIds: ['S18', 'S5'], status: 'verified' },
  class4MainRate: { label: 'Class 4 main rate', value: 600, unit: 'basis-points', provision: 'SSCBA 1992 s 15(3ZA)(a)', sourceIds: ['S18', 'S5'], status: 'verified' },
  class4UpperRate: { label: 'Class 4 additional rate', value: 200, unit: 'basis-points', provision: 'SSCBA 1992 s 15(3ZA)(b)', sourceIds: ['S18', 'S5'], status: 'verified' },
} satisfies Record<string, RateEntry>

const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const PCT = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 })

function formatPence(pence: Pence): string {
  return GBP.format(pence / 100)
}

function formatSigned(pence: Pence): string {
  return pence < 0 ? `(−${formatPence(-pence)})` : formatPence(pence)
}

function formatBp(bp: number): string {
  return `${PCT.format(bp / 100)}%`
}

function formatRate(rate: RateEntry): string {
  return rate.unit === 'pence' ? formatPence(rate.value) : formatBp(rate.value)
}

function parseMoney(raw: string): { value: Pence; error?: string } {
  const cleaned = raw.replace(/[£,\s]/g, '')
  if (cleaned === '') return { value: 0 }
  if (cleaned.startsWith('-')) return { value: 0, error: 'Enter a positive amount, or use the losses field where one is offered.' }
  if (!/^\d+(?:\.\d{0,2})?$/.test(cleaned)) return { value: 0, error: 'Enter a positive amount in pounds, for example 1,250.00.' }
  const [pounds, fraction = ''] = cleaned.split('.')
  const value = Number(pounds) * 100 + Number((fraction + '00').slice(0, 2))
  if (!Number.isSafeInteger(value)) return { value: 0, error: 'That amount is too large for this calculator.' }
  return { value }
}

function grossUp(net: Pence): Pence {
  return Math.round((net * 5) / 4)
}

function taxOn(amount: Pence, rateBp: number): Pence {
  return Math.round((amount * rateBp) / 10000)
}

function bandAt(position: Pence, basicLimit: Pence, higherLimit: Pence): Band {
  if (position < basicLimit) return 'basic'
  if (position < higherLimit) return 'higher'
  return 'additional'
}

function baseRate(band: Band, type: IncomeType): number {
  if (type === 'dividend') {
    if (band === 'basic') return RATES.dividendOrdinaryRate.value
    if (band === 'higher') return RATES.dividendUpperRate.value
    return RATES.dividendAdditionalRate.value
  }
  if (band === 'basic') return RATES.basicRate.value
  if (band === 'higher') return RATES.higherRate.value
  return RATES.additionalRate.value
}

function splitByBand(type: IncomeType, amount: Pence, start: Pence, basicLimit: Pence, higherLimit: Pence): Slice[] {
  if (amount <= 0) return []
  const out: Slice[] = []
  let position = start
  let left = amount
  while (left > 0) {
    const band = bandAt(position, basicLimit, higherLimit)
    const boundary = band === 'basic' ? basicLimit : band === 'higher' ? higherLimit : Number.POSITIVE_INFINITY
    const take = Math.min(left, boundary - position)
    out.push({ band, incomeType: type, from: position, to: position + take, amount: take, rateBp: baseRate(band, type), tax: 0 })
    position += take
    left -= take
  }
  return out
}

interface NilPool {
  amount: Pence
  kind: NilKind
  label: string
}

function applyNil(slices: Slice[], pools: NilPool[]): Slice[] {
  const out: Slice[] = []
  const queue = pools.filter((pool) => pool.amount > 0).map((pool) => ({ ...pool, left: pool.amount }))
  let index = 0
  for (const slice of slices) {
    let position = slice.from
    let left = slice.amount
    while (left > 0 && index < queue.length) {
      const pool = queue[index]
      if (pool.left <= 0) {
        index += 1
        continue
      }
      const take = Math.min(left, pool.left)
      out.push({ ...slice, from: position, to: position + take, amount: take, rateBp: 0, tax: 0, nilKind: pool.kind, nilLabel: pool.label })
      position += take
      left -= take
      pool.left -= take
    }
    if (left > 0) {
      out.push({ ...slice, from: position, to: position + left, amount: left, rateBp: slice.rateBp, tax: taxOn(left, slice.rateBp) })
    }
  }
  return out
}

function personalAllowance(adjustedNetIncome: Pence): { before: Pence; reduction: Pence; allowance: Pence } {
  const before = RATES.personalAllowance.value
  const excess = adjustedNetIncome - RATES.paTaperThreshold.value
  if (excess <= 0) return { before, reduction: 0, allowance: before }
  const raw = before - excess / 2
  const allowance = Math.max(0, Math.ceil(raw / 100) * 100)
  return { before, reduction: before - allowance, allowance }
}

function calculate(inputs: Inputs): Calc {
  const nonSavings = inputs.tradingProfit + inputs.employment
  const totalIncome = nonSavings + inputs.savings + inputs.dividends
  const reliefs = 0
  const netIncome = totalIncome - reliefs
  const grossGiftAid = grossUp(inputs.giftAid)
  const grossPension = grossUp(inputs.pension)
  const adjustedNetIncome = Math.max(0, netIncome - grossGiftAid - grossPension)
  const pa = personalAllowance(adjustedNetIncome)
  const taxableIncome = Math.max(0, totalIncome - pa.allowance)
  const basicRateLimit = RATES.basicRateLimit.value + grossGiftAid + grossPension
  const higherRateLimit = RATES.higherRateLimit.value + grossGiftAid + grossPension

  let paLeft = pa.allowance
  const nonSavingsTaxable = Math.max(0, nonSavings - paLeft)
  paLeft = Math.max(0, paLeft - nonSavings)
  const savingsTaxable = Math.max(0, inputs.savings - paLeft)
  paLeft = Math.max(0, paLeft - inputs.savings)
  const dividendsTaxable = Math.max(0, inputs.dividends - paLeft)

  const startingRateAvailable = Math.max(0, RATES.savingsStartingRateLimit.value - nonSavingsTaxable)
  const highestBand = taxableIncome <= basicRateLimit ? 'basic' : taxableIncome <= higherRateLimit ? 'higher' : 'additional'
  const psaAvailable = highestBand === 'additional' ? RATES.psaAdditional.value : highestBand === 'higher' ? RATES.psaHigher.value : RATES.psaBasic.value
  const startingRateUsed = Math.min(savingsTaxable, startingRateAvailable)
  const psaUsed = Math.min(savingsTaxable - startingRateUsed, psaAvailable)
  const dividendAllowanceUsed = Math.min(dividendsTaxable, RATES.dividendAllowance.value)

  let cursor = 0
  const nonSavingsSlices = applyNil(splitByBand('non-savings', nonSavingsTaxable, cursor, basicRateLimit, higherRateLimit), [])
  cursor += nonSavingsTaxable
  const savingsSlices = applyNil(splitByBand('savings', savingsTaxable, cursor, basicRateLimit, higherRateLimit), [
    { amount: startingRateUsed, kind: 'starting', label: 'Starting rate for savings' },
    { amount: psaUsed, kind: 'psa', label: 'Personal savings allowance' },
  ])
  cursor += savingsTaxable
  const dividendSlices = applyNil(splitByBand('dividend', dividendsTaxable, cursor, basicRateLimit, higherRateLimit), [
    { amount: dividendAllowanceUsed, kind: 'dividend', label: 'Dividend allowance' },
  ])
  const slices = [...nonSavingsSlices, ...savingsSlices, ...dividendSlices]
  const incomeTax = slices.reduce((sum, slice) => sum + slice.tax, 0)

  const class1Base = Math.max(0, Math.min(inputs.employment, RATES.class1UpperEarningsLimit.value) - RATES.class1PrimaryThreshold.value)
  const class1UpperBase = Math.max(0, inputs.employment - RATES.class1UpperEarningsLimit.value)
  const class1 = taxOn(class1Base, RATES.class1MainRate.value) + taxOn(class1UpperBase, RATES.class1UpperRate.value)
  const class4Base = Math.max(0, Math.min(inputs.tradingProfit, RATES.class4UpperProfitsLimit.value) - RATES.class4LowerProfitsLimit.value)
  const class4UpperBase = Math.max(0, inputs.tradingProfit - RATES.class4UpperProfitsLimit.value)
  const class4 = taxOn(class4Base, RATES.class4MainRate.value) + taxOn(class4UpperBase, RATES.class4UpperRate.value)
  const class2 = 0
  const nic = class1 + class2 + class4
  const total = incomeTax + nic
  const effectiveBp = totalIncome > 0 ? Math.round((total * 10000) / totalIncome) : 0

  const warnings: Calc['warnings'] = []
  if (pa.reduction > 0) warnings.push({ tone: 'warn', text: `Adjusted net income is ${formatPence(adjustedNetIncome)}, so the personal allowance is reduced by ${formatPence(pa.reduction)}. The taper creates the 60% effective band between £100,000 and £125,140.` })
  if (savingsTaxable > 0 && startingRateAvailable === 0) warnings.push({ tone: 'warn', text: 'The starting rate for savings is unavailable because non-savings taxable income is £5,000 or more.' })
  if (inputs.savings > 0 && psaAvailable < RATES.psaBasic.value) warnings.push({ tone: 'info', text: `The personal savings allowance is ${formatPence(psaAvailable)} because the highest band reached is the ${highestBand} band.` })
  if (grossGiftAid + grossPension > 0) warnings.push({ tone: 'info', text: `Gift Aid and relief-at-source pension contributions extend both the basic and higher rate limits by ${formatPence(grossGiftAid + grossPension)} in total.` })
  if (inputs.dividends > 0) warnings.push({ tone: 'info', text: `The ${formatPence(RATES.dividendAllowance.value)} dividend allowance is a 0% rate, not a deduction: it still uses band space.` })
  if (inputs.savings > 0 || inputs.dividends > 0) warnings.push({ tone: 'info', text: 'National insurance is charged on earnings and trading profits only. Savings interest and dividends attract no NIC.' })

  return {
    inputs, nonSavings, savings: inputs.savings, dividends: inputs.dividends, totalIncome, reliefs, netIncome,
    grossGiftAid, grossPension, adjustedNetIncome, paBeforeTaper: pa.before, paReduction: pa.reduction,
    personalAllowance: pa.allowance, taxableIncome, basicRateLimit, higherRateLimit,
    nonSavingsTaxable, savingsTaxable, dividendsTaxable, startingRateAvailable, startingRateUsed,
    psaAvailable, psaUsed, dividendAllowanceUsed, slices, incomeTax, class1, class2, class4, nic, total,
    effectiveBp, warnings,
  }
}

function sliceLabel(slice: Slice): string {
  if (slice.nilKind === 'starting') return 'Savings income at the starting rate for savings'
  if (slice.nilKind === 'psa') return 'Savings income within the personal savings allowance'
  if (slice.nilKind === 'dividend') return 'Dividends within the dividend allowance'
  if (slice.incomeType === 'dividend') {
    if (slice.band === 'basic') return 'Dividends at the dividend ordinary rate'
    if (slice.band === 'higher') return 'Dividends at the dividend upper rate'
    return 'Dividends at the dividend additional rate'
  }
  if (slice.incomeType === 'savings') {
    if (slice.band === 'basic') return 'Savings income at the basic rate'
    if (slice.band === 'higher') return 'Savings income at the higher rate'
    return 'Savings income at the additional rate'
  }
  if (slice.band === 'basic') return 'Non-savings income at the basic rate'
  if (slice.band === 'higher') return 'Non-savings income at the higher rate'
  return 'Non-savings income at the additional rate'
}

function sliceSources(slice: Slice): string[] {
  if (slice.nilKind === 'starting') return ['S20', 'S4']
  if (slice.nilKind === 'psa') return ['S22', 'S4']
  if (slice.nilKind === 'dividend') return ['S14', 'S3']
  if (slice.incomeType === 'dividend') return ['S14', 'S15', 'S3']
  if (slice.band === 'basic') return ['S13', 'S2']
  if (slice.band === 'higher') return ['S13', 'S2']
  return ['S13', 'S2']
}

function buildLedger(calc: Calc): LedgerLine[] {
  const lines: LedgerLine[] = []
  let run = 0
  const add = (line: Omit<LedgerLine, 'running'>) => {
    run = line.amount + (line.kind === 'subtotal' ? 0 : run)
    lines.push({ ...line, running: run })
  }
  add({ id: 'trade', stage: 'Total income', step: '3', label: 'Trading profit (self-employed)', formula: 'Self-employed trading profit entered', amount: calc.inputs.tradingProfit, kind: 'addition', sourceIds: ['S5'] })
  add({ id: 'employment', stage: 'Total income', step: '3', label: 'Employment income', formula: 'Gross salary entered', amount: calc.inputs.employment, kind: 'addition', sourceIds: ['S7'] })
  add({ id: 'savings', stage: 'Total income', step: '3', label: 'Savings interest', formula: 'Non-ISA savings interest entered', amount: calc.savings, kind: 'addition', sourceIds: ['S23'] })
  add({ id: 'dividends', stage: 'Total income', step: '3', label: 'Dividends', formula: 'Dividend income entered', amount: calc.dividends, kind: 'addition', sourceIds: ['S23'] })
  lines.push({ id: 'total-income', stage: 'Total income', step: '3', label: 'Total income', formula: `${formatPence(calc.nonSavings)} non-savings + ${formatPence(calc.savings)} savings + ${formatPence(calc.dividends)} dividends`, amount: calc.totalIncome, running: calc.totalIncome, kind: 'subtotal', sourceIds: [] })

  add({ id: 'reliefs', stage: 'Reliefs', step: '4', label: 'Reliefs that reduce total income', formula: 'No gross pension contribution or trading loss entered. Gift Aid and relief-at-source pension are not deducted here.', amount: -calc.reliefs, kind: 'deduction', sourceIds: [] })
  lines.push({ id: 'net-income', stage: 'Reliefs', step: '4', label: 'Net income', formula: `${formatPence(calc.totalIncome)} − ${formatPence(calc.reliefs)}`, amount: calc.netIncome, running: calc.netIncome, kind: 'subtotal', sourceIds: [] })

  run = calc.netIncome
  add({ id: 'gift-aid', stage: 'Adjusted net income', step: '5', label: 'Less: Gift Aid (grossed up)', formula: `${formatPence(calc.inputs.giftAid)} × 1.25 = ${formatPence(calc.grossGiftAid)}`, amount: -calc.grossGiftAid, kind: 'deduction', sourceIds: ['S16', 'S11', 'S9'] })
  add({ id: 'pension', stage: 'Adjusted net income', step: '5', label: 'Less: relief-at-source pension (grossed up)', formula: `${formatPence(calc.inputs.pension)} × 1.25 = ${formatPence(calc.grossPension)}`, amount: -calc.grossPension, kind: 'deduction', sourceIds: ['S17', 'S10', 'S9'] })
  lines.push({ id: 'ani', stage: 'Adjusted net income', step: '5', label: 'Adjusted net income', formula: `${formatPence(calc.netIncome)} − ${formatPence(calc.grossGiftAid + calc.grossPension)}`, amount: calc.adjustedNetIncome, running: calc.adjustedNetIncome, kind: 'subtotal', sourceIds: ['S9'] })

  lines.push({ id: 'pa-before', stage: 'Personal allowance', step: '6', label: 'Personal allowance before taper', formula: 'Standard personal allowance', amount: calc.paBeforeTaper, running: calc.paBeforeTaper, kind: 'addition', sourceIds: ['S12', 'S1'] })
  if (calc.paReduction > 0) {
    lines.push({ id: 'pa-taper', stage: 'Personal allowance', step: '6', label: 'Less: taper (£1 for every £2 above £100,000)', formula: `(${formatPence(calc.adjustedNetIncome)} − ${formatPence(RATES.paTaperThreshold.value)}) ÷ 2 = ${formatPence(calc.paReduction)}; allowance rounded up to the next whole pound`, amount: -calc.paReduction, running: calc.personalAllowance, kind: 'deduction', sourceIds: ['S12', 'S2'] })
  }
  lines.push({ id: 'pa', stage: 'Personal allowance', step: '6', label: 'Personal allowance', formula: calc.paReduction > 0 ? `${formatPence(calc.paBeforeTaper)} − ${formatPence(calc.paReduction)}` : 'Adjusted net income is at or below £100,000, so no taper applies', amount: calc.personalAllowance, running: calc.personalAllowance, kind: 'subtotal', sourceIds: ['S12'] })

  lines.push({ id: 'taxable', stage: 'Taxable income', step: '7', label: 'Taxable income', formula: `${formatPence(calc.totalIncome)} − ${formatPence(calc.personalAllowance)}`, amount: calc.taxableIncome, running: calc.taxableIncome, kind: 'subtotal', sourceIds: [] })

  // Each stage counts from zero. Band allocation is a slice of taxable income, not additional
  // income on top of it, so the running total must not carry the income figure in.
  run = 0
  let allocated = 0
  const bands: Band[] = ['basic', 'higher', 'additional']
  for (const band of bands) {
    const amount = calc.slices.filter((slice) => slice.band === band).reduce((sum, slice) => sum + slice.amount, 0)
    if (amount === 0) continue
    allocated += amount
    const limit = band === 'basic' ? calc.basicRateLimit : band === 'higher' ? calc.higherRateLimit : null
    add({ id: `alloc-${band}`, stage: 'Band allocation', step: '9', label: `${band[0].toUpperCase()}${band.slice(1)} band`, formula: limit === null ? 'Income above the higher rate limit' : `Taxable income up to ${formatPence(limit)}${calc.grossGiftAid + calc.grossPension > 0 ? ' (limits extended by relief)' : ''}`, amount, kind: 'allocation', sourceIds: ['S13'] })
  }
  lines.push({ id: 'alloc-total', stage: 'Band allocation', step: '9', label: 'Taxable income allocated to bands', formula: 'Sum of the band slices; nil-rate slices still use band space', amount: allocated, running: allocated, kind: 'subtotal', sourceIds: ['S23'] })

  run = 0
  for (const slice of calc.slices) {
    add({ id: `tax-${slice.incomeType}-${slice.band}-${slice.from}-${slice.nilKind ?? 'taxed'}`, stage: 'Income tax', step: '10', label: sliceLabel(slice), formula: `${formatPence(slice.amount)} × ${formatBp(slice.rateBp)} = ${formatPence(slice.tax)}`, amount: slice.tax, kind: 'tax', sourceIds: sliceSources(slice) })
  }
  lines.push({ id: 'income-tax', stage: 'Income tax', step: '10', label: 'Income tax', formula: 'Sum of the tax on each slice', amount: calc.incomeTax, running: calc.incomeTax, kind: 'subtotal', sourceIds: [] })

  run = 0
  if (calc.inputs.employment > 0) {
    const mainBase = Math.max(0, Math.min(calc.inputs.employment, RATES.class1UpperEarningsLimit.value) - RATES.class1PrimaryThreshold.value)
    const upperBase = Math.max(0, calc.inputs.employment - RATES.class1UpperEarningsLimit.value)
    add({ id: 'class1-main', stage: 'National insurance', step: '11', label: 'Class 1 employee main rate', formula: `(${formatPence(Math.min(calc.inputs.employment, RATES.class1UpperEarningsLimit.value))} − ${formatPence(RATES.class1PrimaryThreshold.value)}) × 8% = ${formatPence(taxOn(mainBase, RATES.class1MainRate.value))}`, amount: taxOn(mainBase, RATES.class1MainRate.value), kind: 'tax', sourceIds: ['S7', 'S6'] })
    add({ id: 'class1-upper', stage: 'National insurance', step: '11', label: 'Class 1 employee upper rate', formula: `(${formatPence(calc.inputs.employment)} − ${formatPence(RATES.class1UpperEarningsLimit.value)}) × 2%, floored at zero`, amount: taxOn(upperBase, RATES.class1UpperRate.value), kind: 'tax', sourceIds: ['S7', 'S6'] })
  }
  if (calc.inputs.tradingProfit > 0) {
    const mainBase = Math.max(0, Math.min(calc.inputs.tradingProfit, RATES.class4UpperProfitsLimit.value) - RATES.class4LowerProfitsLimit.value)
    const upperBase = Math.max(0, calc.inputs.tradingProfit - RATES.class4UpperProfitsLimit.value)
    add({ id: 'class4-main', stage: 'National insurance', step: '11', label: 'Class 4 self-employed main rate', formula: `(${formatPence(Math.min(calc.inputs.tradingProfit, RATES.class4UpperProfitsLimit.value))} − ${formatPence(RATES.class4LowerProfitsLimit.value)}) × 6% = ${formatPence(taxOn(mainBase, RATES.class4MainRate.value))}`, amount: taxOn(mainBase, RATES.class4MainRate.value), kind: 'tax', sourceIds: ['S18', 'S5'] })
    add({ id: 'class4-upper', stage: 'National insurance', step: '11', label: 'Class 4 self-employed additional rate', formula: `(${formatPence(calc.inputs.tradingProfit)} − ${formatPence(RATES.class4UpperProfitsLimit.value)}) × 2%, floored at zero`, amount: taxOn(upperBase, RATES.class4UpperRate.value), kind: 'tax', sourceIds: ['S18', 'S5'] })
    const class2Text = calc.inputs.tradingProfit >= RATES.class2SmallProfitsThreshold.value
      ? `Profits are at or above ${formatPence(RATES.class2SmallProfitsThreshold.value)}: Class 2 is treated as paid, so the liability is nil`
      : `Profits are below ${formatPence(RATES.class2SmallProfitsThreshold.value)}: Class 2 is voluntary at ${formatPence(RATES.class2WeeklyRate.value)} a week, so the liability is nil`
    add({ id: 'class2', stage: 'National insurance', step: '11', label: 'Class 2', formula: class2Text, amount: 0, kind: 'tax', sourceIds: ['S19', 'S5'] })
  }
  if (calc.inputs.employment === 0 && calc.inputs.tradingProfit === 0) {
    add({ id: 'nic-none', stage: 'National insurance', step: '11', label: 'No Class 1 or Class 4', formula: 'No employment income and no trading profit', amount: 0, kind: 'tax', sourceIds: [] })
  }
  lines.push({ id: 'nic', stage: 'National insurance', step: '11', label: 'National insurance', formula: 'Class 1 + Class 2 + Class 4. NIC is not charged on savings or dividends.', amount: calc.nic, running: calc.nic, kind: 'subtotal', sourceIds: [] })

  run = 0
  add({ id: 'total', stage: 'Total', step: '12', label: 'Total income tax and national insurance', formula: `${formatPence(calc.incomeTax)} income tax + ${formatPence(calc.nic)} NIC = ${formatPence(calc.total)}`, amount: calc.total, kind: 'subtotal', sourceIds: [] })

  return lines
}

interface MarginalRow {
  key: string
  label: string
  incomeBp: number
  nicBp: number
  combinedBp: number
  note: string
}

function lastRate(calc: Calc, type: IncomeType): number {
  const matching = calc.slices.filter((slice) => slice.incomeType === type)
  if (matching.length > 0) return matching[matching.length - 1].rateBp
  const position = type === 'non-savings' ? 0 : type === 'savings' ? calc.nonSavingsTaxable : calc.taxableIncome
  return baseRate(bandAt(position, calc.basicRateLimit, calc.higherRateLimit), type)
}

function buildMarginal(calc: Calc): { rows: MarginalRow[]; inTaper: boolean } {
  const taperMultiplier = calc.paReduction > 0 && calc.personalAllowance > 0 ? 1.5 : 1
  const inTaper = taperMultiplier > 1
  const nonSavingsBp = lastRate(calc, 'non-savings') * taperMultiplier
  const savingsBp = lastRate(calc, 'savings') * taperMultiplier
  const dividendBp = lastRate(calc, 'dividend') * taperMultiplier
  const class1Bp = calc.inputs.employment > RATES.class1UpperEarningsLimit.value ? RATES.class1UpperRate.value : calc.inputs.employment > RATES.class1PrimaryThreshold.value ? RATES.class1MainRate.value : 0
  const class4Bp = calc.inputs.tradingProfit > RATES.class4UpperProfitsLimit.value ? RATES.class4UpperRate.value : calc.inputs.tradingProfit > RATES.class4LowerProfitsLimit.value ? RATES.class4MainRate.value : 0
  const rows: MarginalRow[] = [
    { key: 'trade', label: 'Trading profit', incomeBp: nonSavingsBp, nicBp: class4Bp, combinedBp: nonSavingsBp + class4Bp, note: 'Income tax plus Class 4' },
    { key: 'employment', label: 'Employment income', incomeBp: nonSavingsBp, nicBp: class1Bp, combinedBp: nonSavingsBp + class1Bp, note: 'Income tax plus Class 1' },
    { key: 'savings', label: 'Savings interest', incomeBp: savingsBp, nicBp: 0, combinedBp: savingsBp, note: 'No NIC on savings' },
    { key: 'dividends', label: 'Dividends', incomeBp: dividendBp, nicBp: 0, combinedBp: dividendBp, note: 'No NIC on dividends' },
  ]
  return { rows, inTaper }
}

interface Scenario {
  id: Exclude<ScenarioId, 'blank'>
  title: string
  facts: string
  inputs: InputStrings
  expected: {
    totalIncome: Pence
    personalAllowance: Pence
    taxableIncome: Pence
    incomeTax: Pence
    class1: Pence
    class4: Pence
    total: Pence
  }
  /** The bank questions this scenario practises, in the order the picker offers them. The text is
   *  never copied here: it is resolved from the same build the quiz reads, so the scenario and the
   *  bank cannot disagree. A question belongs here only if its own stem uses this scenario's
   *  figures; a question that prescribes different figures teaches a different calculation and is
   *  attached to the scenario whose inputs it does use, or to none. */
  questionIds: string[]
}

const BLANK_INPUTS: InputStrings = { tradingProfit: '', employment: '', savings: '', dividends: '', pension: '', giftAid: '' }

const SCENARIOS: Scenario[] = [
  {
    id: 'a',
    title: 'Scenario A — sole trader, £60,000 profit',
    facts:
      'Amara is a sole trader. Her accounts for the year to 5 April 2027 show turnover of £84,000 and allowable expenses of £24,000. She bought equipment qualifying for capital allowances of £0 (it was fully expensed). She has no other income, no pension contributions and makes no Gift Aid donations. She claims expenses, not the trading allowance. Trading profit is therefore £84,000 − £24,000 = £60,000. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, tradingProfit: '60000' },
    expected: { totalIncome: 6000000, personalAllowance: 1257000, taxableIncome: 4743000, incomeTax: 1143200, class1: 0, class4: 245660, total: 1388860 },
    questionIds: ['flk1-business-law-and-practice-0002'],
  },
  {
    id: 'b',
    title: 'Scenario B — director, salary and dividends',
    facts:
      'Ben is a director and employee of a trading company. He is paid a salary of £45,000 and receives dividends of £40,000 in 2026/27. He has no savings income, no pension contributions and makes no Gift Aid donations. The salary is employment income and is charged to Class 1 NIC. The dividends are the top slice of income, charged at dividend rates, and attract no NIC. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, employment: '45000', dividends: '40000' },
    expected: { totalIncome: 8500000, personalAllowance: 1257000, taxableIncome: 7243000, incomeTax: 1941476, class1: 259440, class4: 0, total: 2200916 },
    // 0016 is the same director on the same 45,000 salary, with 25,000 of dividends rather than
    // 40,000. Its own option B (13,927.26) is what calculate() gives for those figures, and the
    // extra dividend inside the higher band is the slice 0004 (40,000 dividends) does not reach.
    questionIds: ['flk1-business-law-and-practice-0004', 'flk1-business-law-and-practice-0016'],
  },
  {
    id: 'c',
    title: 'Scenario C — the £110,000 taper',
    facts:
      'Cleo is a sole trader with trading profit of £110,000. She has no other income and no reliefs. Her adjusted net income is therefore £110,000, inside the £100,000 to £125,140 taper zone. The personal allowance is reduced by £1 for every £2 above £100,000. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, tradingProfit: '110000' },
    expected: { totalIncome: 11000000, personalAllowance: 757000, taxableIncome: 10243000, incomeTax: 3343200, class1: 0, class4: 345660, total: 3688860 },
    questionIds: ['flk1-business-law-and-practice-0003'],
  },
  {
    id: 'd',
    title: 'Scenario D — savings and the personal savings allowance',
    facts:
      'Dara is employed on a salary of £30,000 and also receives £3,000 of non-ISA savings interest. She has no other income, no pension contributions and makes no Gift Aid donations. Adjusted net income is £33,000, so the personal allowance is not tapered. Savings income is taxed after non-savings income, so the basic-rate personal savings allowance of £1,000 is available, and the £3,000 of interest therefore uses £1,000 at 0% and £2,000 at 20%. Interest and salary both sit inside the basic band. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, employment: '30000', savings: '3000' },
    expected: { totalIncome: 3300000, personalAllowance: 1257000, taxableIncome: 2043000, incomeTax: 388600, class1: 139440, class4: 0, total: 528040 },
    // 0027 teaches the allowance falling from 1,000 to 500, which needs a higher rate taxpayer; it
    // uses 60,000 of salary and 4,000 of interest, so it belongs to no scenario here and is not
    // attached. This scenario is the basic-rate case, with the 1,000 allowance intact.
    questionIds: ['flk1-business-law-and-practice-0006'],
  },
  {
    id: 'e',
    title: 'Scenario E — Gift Aid and the extended bands',
    facts:
      'Cleo is a sole trader with trading profit of £110,000 and makes a Gift Aid donation of £2,000 net. She has no other income, no pension contributions and claims no reliefs. The donation is grossed up to £2,500. It is not deducted from total income: it reduces adjusted net income to £107,500, which cuts the personal allowance to £8,820, and it extends both the basic and higher rate limits by £2,500. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, tradingProfit: '110000', giftAid: '2000' },
    expected: { totalIncome: 11000000, personalAllowance: 882000, taxableIncome: 10118000, incomeTax: 3243200, class1: 0, class4: 345660, total: 3588860 },
    questionIds: ['flk1-business-law-and-practice-0005'],
  },
  // Salary of £60,000 in 2026/27, worked through calculate() above.
  // Total income £60,000. Adjusted net income is below £100,000, so no taper:
  // personal allowance £12,570, taxable income £60,000 − £12,570 = £47,430.
  // Bands: basic limit £37,700, so £37,700 at 20% = £7,540; the remaining
  // £47,430 − £37,700 = £9,730 is above the basic limit and below the £125,140
  // higher rate limit, so it is at 40% = £3,892. Income tax £7,540 + £3,892 = £11,432.
  // Class 1: primary threshold £12,570, upper earnings limit £50,270.
  // Main band £50,270 − £12,570 = £37,700 at 8% = £3,016.
  // Upper band £60,000 − £50,270 = £9,730 at 2% = £194.60. Class 1 = £3,210.60.
  // Class 4: no trading profit. Total £11,432 + £3,210.60 = £14,642.60.
  {
    id: 'f',
    title: 'Scenario F — salary and employee national insurance',
    facts:
      'Fiona is a director and employee of a trading company. She is paid a salary of £60,000 in 2026/27. She has no other income, no savings income, no dividends, no pension contributions and makes no Gift Aid donations. The salary is employment income and is charged to employee Class 1 NIC, whose bands run from the primary threshold of £12,570 to the upper earnings limit of £50,270, at 8% between those limits and 2% above the upper earnings limit. The personal allowance of £12,570 applies in full, the basic band runs to £37,700 of taxable income, and the salary above that sits in the higher band. England and Wales, 2026/27.',
    inputs: { ...BLANK_INPUTS, employment: '60000' },
    expected: { totalIncome: 6000000, personalAllowance: 1257000, taxableIncome: 4743000, incomeTax: 1143200, class1: 321060, class4: 0, total: 1464260 },
    questionIds: ['flk1-business-law-and-practice-0018'],
  },
]

const SCENARIO_IDS = SCENARIOS.map((item) => item.id)

/** A picker label short enough for a button: the question's own subject, not its id. */
const QUESTION_LABELS: Record<string, string> = {
  'flk1-business-law-and-practice-0002': 'Income tax on trading profit',
  'flk1-business-law-and-practice-0003': 'Income tax with the allowance tapered',
  'flk1-business-law-and-practice-0004': 'Income tax on salary and dividends',
  'flk1-business-law-and-practice-0005': 'Gift Aid: allowance and band',
  'flk1-business-law-and-practice-0006': 'Savings and the £1,000 allowance',
  'flk1-business-law-and-practice-0016': 'Dividends split across two bands',
  'flk1-business-law-and-practice-0018': 'Salary and employee Class 1',
}

function questionLabel(id: string): string {
  return QUESTION_LABELS[id] ?? id
}

/**
 * One scenario, several bank questions.
 *
 * The picker is a row of buttons rather than a select because there are at most a handful of
 * questions and each needs a readable label. The first id is the default, so the sim behaves exactly
 * as it did when it carried a single question. QuestionShell owns its state in plain useState, so
 * remounting it per id (via `key`) gives each question a clean slate: two questions never share a
 * radio group, and switching away never leaves the next question pre-answered or pre-checked. The
 * picker separately records which questions have been checked, so "start again" is a choice the
 * reader makes rather than a reset they are surprised by.
 */
function ScenarioQuestions({ scenario }: { scenario: Scenario }) {
  // A deep link from question feedback names the question the reader came from; anything else, or an
  // id this scenario does not carry, falls back to the first question.
  const [selectedId, setSelectedId] = useState(() => {
    const asked = requestedQuestion()
    return asked && scenario.questionIds.includes(asked) ? asked : scenario.questionIds[0]
  })
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  const question = simulatorQuestion(selectedId)

  // A scenario change replaces this component (keyed on scenario id below), so the selection can
  // never point at an id from the previous scenario.
  const needsPicker = scenario.questionIds.length > 1
  const missing = scenario.questionIds.filter((id) => simulatorQuestion(id) === undefined)

  return (
    <div className="it-question">
      {needsPicker && (
        <div className="it-question-picker">
          <span className="it-question-picker-label" id={`it-picker-${scenario.id}`}>
            {scenario.questionIds.length} practice questions on these figures
          </span>
          <div className="it-question-picker-options" role="group" aria-labelledby={`it-picker-${scenario.id}`}>
            {scenario.questionIds.map((id, index) => {
              const present = simulatorQuestion(id) !== undefined
              return (
                <button
                  key={id}
                  type="button"
                  className="it-question-pick"
                  aria-pressed={id === selectedId}
                  title={present ? id : `${id}: not in this build`}
                  onClick={() => setSelectedId(id)}
                >
                  <span className="it-question-pick-num">Question {index + 1}</span>
                  <span className="it-question-pick-name">{questionLabel(id)}{!present && ' (not in this build)'}</span>
                  {checkedIds.includes(id) && <span className="it-question-pick-done">Checked</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {question ? (
        <QuestionShell
          key={selectedId}
          question={question}
          notes={stepNotes(selectedId)}
          name={`it-answer-${scenario.id}-${selectedId}`}
          context={scenario.title}
          onCheck={() => setCheckedIds((current) => (current.includes(selectedId) ? current : [...current, selectedId]))}
        />
      ) : (
        <p className="sim-note it-question-missing">
          {missing.length > 1
            ? `${missing.length} of this scenario's ${scenario.questionIds.length} bank questions (${missing.join(', ')}) are not in the current build of the question data, so no practice question is shown for the one you picked. The others are still offered above, and the calculator still works.`
            : `The bank question ${selectedId} for this scenario is not in the current build of the question data${missing.length === 1 && scenario.questionIds.length > 1 ? ', so no practice question is shown for it. The other questions are still offered above' : ', so no practice question is shown'}, and the calculator still works.`}
        </p>
      )}
    </div>
  )
}

interface MoneyFieldProps {
  id: string
  label: string
  hint: string
  why: string
  value: string
  error?: string
  onChange: (value: string) => void
  onBlur: () => void
}

function MoneyField({ id, label, hint, why, value, error, onChange, onBlur }: MoneyFieldProps) {
  return (
    <div className="it-field-block">
      <label className="sim-field" htmlFor={id}>
        <span>{label}</span>
        <span className="it-money">
          <span aria-hidden="true">£</span>
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            placeholder="0"
          />
        </span>
      </label>
      <p className="it-hint" id={`${id}-hint`}>{hint}</p>
      {error && <p className="it-error" id={`${id}-error`} role="alert">{error}</p>}
      <details className="it-why">
        <summary>Why this field?</summary>
        <p>{why}</p>
      </details>
    </div>
  )
}

function BandBar({ calc }: { calc: Calc }) {
  const total = calc.personalAllowance + calc.taxableIncome
  const [pinned, setPinned] = useState<string | null>(null)
  const bands: Band[] = ['basic', 'higher', 'additional']
  if (total <= 0) {
    return <p className="sim-note">Enter income to see the basic, higher and additional bands.</p>
  }
  return (
    <div className="it-bar-wrap">
      <div className="it-bar" role="img" aria-label={`Income stacked across the personal allowance and the basic, higher and additional bands. Total ${formatPence(total)}.`}>
        {calc.personalAllowance > 0 && (
          <div
            className="it-bar-pa"
            style={{ width: `${(calc.personalAllowance / total) * 100}%` }}
            title={`Personal allowance ${formatPence(calc.personalAllowance)}: not taxed`}
            onClick={() => setPinned(pinned === 'pa' ? null : `Personal allowance ${formatPence(calc.personalAllowance)}: not taxed`)}
          >
            {calc.personalAllowance / total > 0.1 && <span>PA {formatPence(calc.personalAllowance)}</span>}
          </div>
        )}
        {bands.map((band) => {
          const slices = calc.slices.filter((slice) => slice.band === band)
          const bandAmount = slices.reduce((sum, slice) => sum + slice.amount, 0)
          if (bandAmount === 0) return null
          return (
            <div key={band} className={`it-band it-band-${band}`} style={{ width: `${(bandAmount / total) * 100}%` }} title={`${band} band: ${formatPence(bandAmount)}`}>
              {slices.map((slice, index) => {
                const text = `${sliceLabel(slice)}: ${formatPence(slice.amount)} at ${formatBp(slice.rateBp)} = ${formatPence(slice.tax)}`
                return (
                  <div
                    key={`${slice.incomeType}-${slice.from}-${index}`}
                    className={`it-slice it-slice-${slice.incomeType}`}
                    style={{ width: `${(slice.amount / bandAmount) * 100}%` }}
                    title={text}
                    onClick={() => setPinned(pinned === text ? null : text)}
                  />
                )
              })}
              {bandAmount / total > 0.08 && <span className="it-band-label">{band} {formatPence(bandAmount)}</span>}
            </div>
          )
        })}
      </div>
      <p className="it-bar-readout" aria-live="polite">
        {pinned ?? <span className="sim-note">Tap a slice to see its rate and tax.</span>}
      </p>
      <div className="it-legend" aria-hidden="true">
        <span><i className="it-key it-key-pa" /> Personal allowance (not taxed)</span>
        <span><i className="it-key it-key-ns" /> Non-savings</span>
        <span><i className="it-key it-key-sav" /> Savings</span>
        <span><i className="it-key it-key-div" /> Dividends</span>
      </div>
      <table className="it-sr-only">
        <caption>Band allocation for screen readers</caption>
        <thead><tr><th scope="col">Band or allowance</th><th scope="col">Income type</th><th scope="col">Amount</th><th scope="col">Rate</th><th scope="col">Tax</th></tr></thead>
        <tbody>
          <tr><td>Personal allowance</td><td>Not taxed</td><td>{formatPence(calc.personalAllowance)}</td><td>0%</td><td>{formatPence(0)}</td></tr>
          {calc.slices.map((slice, index) => (
            <tr key={`sr-${slice.incomeType}-${slice.from}-${index}`}><td>{slice.band}</td><td>{slice.incomeType}</td><td>{formatPence(slice.amount)}</td><td>{formatBp(slice.rateBp)}</td><td>{formatPence(slice.tax)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SourceChip({ id }: { id: string }) {
  const source = SOURCES[id as SourceId]
  if (!source) return <span className="it-derived">derived</span>
  return (
    <a className="it-chip" href={source.url} target="_blank" rel="noopener noreferrer" title={source.label} aria-label={`Source ${source.label}`}>
      {id}
    </a>
  )
}

const FIELD_META: Array<{ key: FieldKey; label: string; hint: string; why: string }> = [
  { key: 'tradingProfit', label: 'Trading profit (self-employed)', hint: 'Profits after allowable expenses. Class 4 NIC is charged on this, not on taxable income.', why: 'Trading profit is non-savings income. The personal allowance is set against non-savings income first. Class 4 NIC uses the profit figure, not taxable income.' },
  { key: 'employment', label: 'Employment income (gross salary)', hint: 'Before tax and NIC; include taxable benefits.', why: 'Employment income is non-savings income and attracts Class 1 NIC. It is not the same as take-home pay.' },
  { key: 'savings', label: 'Savings interest', hint: 'Non-ISA interest. Taxed after non-savings income.', why: 'Savings income is the middle slice. It can use the starting rate for savings and the personal savings allowance, both 0% rates that still consume band space.' },
  { key: 'dividends', label: 'Dividends', hint: 'Dividend income before the £500 allowance.', why: 'Dividends are the top slice. The first £500 is taxed at 0% but still uses band space. The rest is taxed at 10.75%, 35.75% or 39.35%.' },
  { key: 'pension', label: 'Pension contribution (relief at source, net paid)', hint: 'What you paid. The provider claims 20%; gross = net × 1.25.', why: 'Relief-at-source pension contributions are not deducted from total income. They reduce adjusted net income and extend both rate limits.' },
  { key: 'giftAid', label: 'Gift Aid donation (net paid)', hint: 'What you paid. Gross = net × 1.25.', why: 'Gift Aid is not deducted from total income. It reduces adjusted net income and extends both the basic and higher rate limits.' },
]

export function IncomeTaxSim() {
  const [inputs, setInputs] = useState<InputStrings>(BLANK_INPUTS)
  const [scenarioId, setScenarioId] = useState<ScenarioId>(() => requestedScene(SCENARIO_IDS) ?? 'blank')
  const [showExpected, setShowExpected] = useState(false)

  const parsed = useMemo(() => {
    const values: Inputs = { tradingProfit: 0, employment: 0, savings: 0, dividends: 0, pension: 0, giftAid: 0 }
    const errors: Partial<Record<FieldKey, string>> = {}
    for (const meta of FIELD_META) {
      const result = parseMoney(inputs[meta.key])
      values[meta.key] = result.value
      if (result.error) errors[meta.key] = result.error
    }
    return { values, errors }
  }, [inputs])

  const calc = useMemo(() => calculate(parsed.values), [parsed])
  const ledger = useMemo(() => buildLedger(calc), [calc])
  const marginal = useMemo(() => buildMarginal(calc), [calc])
  const scenario = SCENARIOS.find((item) => item.id === scenarioId)
  const stages = [...new Set(ledger.map((line) => line.stage))]
  const bands: Band[] = ['basic', 'higher', 'additional']
  const errorCount = Object.keys(parsed.errors).length

  function setField(key: FieldKey, value: string) {
    setInputs((current) => ({ ...current, [key]: value }))
  }

  function tidyField(key: FieldKey) {
    const result = parseMoney(inputs[key])
    if (result.error) return
    if (result.value === 0) {
      setField(key, '')
      return
    }
    const formatted = (result.value / 100).toLocaleString('en-GB', {
      minimumFractionDigits: result.value % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })
    setField(key, formatted)
  }

  function loadScenario(id: ScenarioId) {
    setScenarioId(id)
    setShowExpected(false)
    const target = SCENARIOS.find((item) => item.id === id)
    setInputs(target ? { ...target.inputs } : { ...BLANK_INPUTS })
  }

  const expectedRows = scenario
    ? [
        { label: 'Total income', expected: scenario.expected.totalIncome, current: calc.totalIncome },
        { label: 'Personal allowance', expected: scenario.expected.personalAllowance, current: calc.personalAllowance },
        { label: 'Taxable income', expected: scenario.expected.taxableIncome, current: calc.taxableIncome },
        { label: 'Income tax', expected: scenario.expected.incomeTax, current: calc.incomeTax },
        { label: 'Class 1 NIC', expected: scenario.expected.class1, current: calc.class1 },
        { label: 'Class 4 NIC', expected: scenario.expected.class4, current: calc.class4 },
        { label: 'Total', expected: scenario.expected.total, current: calc.total },
      ]
    : []

  return (
    <div className="it-root">
      <header className="sim-card it-head">
        <div>
          <p className="it-eyebrow">SQE1 FLK1 · Business taxation</p>
          <h2>Income tax and national insurance</h2>
          <p className="sim-note">
            2026/27 (6 April 2026 to 5 April 2027) · England and Wales. Scottish rates and bands are not used.
            {' '}Rates checked {CHECKED_LABEL}. Teaching calculator, not tax advice, not SRA material.
          </p>
        </div>
        <div className="it-head-badges">
          <span className="sim-badge good">Verified · {CHECKED_LABEL}</span>
          <span className="sim-badge">England and Wales</span>
        </div>
      </header>

      <div className="it-layout">
        <aside className="it-inputs">
          <section className="sim-card">
            <h2>Enter the figures</h2>
            <p className="sim-note">The fields follow the calculation order. Changing any figure recalculates immediately.</p>
            <label className="sim-field it-scenario-select">
              <span>Load a scenario</span>
              <select value={scenarioId} onChange={(event) => loadScenario(event.target.value as ScenarioId)}>
                <option value="blank">Blank — enter your own figures</option>
                {SCENARIOS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>

            {scenario && (
              <div className="it-facts">
                <h3>{scenario.title}</h3>
                <p>{scenario.facts}</p>
                <p className="sim-cite">Law as at {CHECKED_LABEL}. England and Wales, 2026/27.</p>
                {scenario && (
                  <ScenarioQuestions key={scenario.id} scenario={scenario} />
                )}
                <button type="button" className="sim-button" onClick={() => setShowExpected((current) => !current)}>
                  {showExpected ? 'Hide the expected result' : 'Show the expected result'}
                </button>
                {showExpected && (
                  <div className="sim-scroll it-expected">
                    <table className="sim-table">
                      <caption>Expected result for {scenario.title}</caption>
                      <thead><tr><th scope="col">Item</th><th scope="col" className="num">Expected</th><th scope="col" className="num">Current</th><th scope="col">Result</th></tr></thead>
                      <tbody>
                        {expectedRows.map((row) => (
                          <tr key={row.label}>
                            <td>{row.label}</td>
                            <td className="num">{formatPence(row.expected)}</td>
                            <td className="num">{formatPence(row.current)}</td>
                            <td><span className={`sim-badge ${row.expected === row.current ? 'good' : 'warn'}`}>{row.expected === row.current ? 'matches' : 'differs'}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <fieldset className="it-fieldset">
              <legend>Income</legend>
              <p className="it-fieldset-note">Employment income attracts Class 1; trading profit attracts Class 4. If you have both, both charges apply to their own income.</p>
              {FIELD_META.filter((meta) => ['tradingProfit', 'employment', 'savings', 'dividends'].includes(meta.key)).map((meta) => (
                <MoneyField key={meta.key} id={`it-${meta.key}`} label={meta.label} hint={meta.hint} why={meta.why} value={inputs[meta.key]} error={parsed.errors[meta.key]} onChange={(value) => setField(meta.key, value)} onBlur={() => tidyField(meta.key)} />
              ))}
            </fieldset>

            <fieldset className="it-fieldset">
              <legend>Reliefs</legend>
              <p className="it-fieldset-note">These are not deductions from total income. They reduce adjusted net income and extend both rate limits.</p>
              {FIELD_META.filter((meta) => ['pension', 'giftAid'].includes(meta.key)).map((meta) => (
                <MoneyField key={meta.key} id={`it-${meta.key}`} label={meta.label} hint={meta.hint} why={meta.why} value={inputs[meta.key]} error={parsed.errors[meta.key]} onChange={(value) => setField(meta.key, value)} onBlur={() => tidyField(meta.key)} />
              ))}
            </fieldset>

            {errorCount > 0 && <p className="it-error" role="alert">Fix the highlighted amounts. The calculation treats an invalid amount as zero until it is corrected.</p>}
            <div className="sim-actions">
              <button type="button" className="sim-button" onClick={() => {
                if (FIELD_META.some((meta) => inputs[meta.key] !== '')) {
                  const ok = window.confirm('Discard this attempt and clear every amount? Nothing is saved.')
                  if (!ok) return
                }
                loadScenario('blank')
              }}>Reset (clear amounts)</button>
            </div>
            <p className="sim-cite">Nothing is stored or sent. The calculation runs in this page.</p>
          </section>
        </aside>

        <main className="it-working">
          <section className="sim-card it-summary" aria-live="polite">
            <div className="it-summary-grid">
              <div><span>Income tax</span><strong className="sim-figure">{formatPence(calc.incomeTax)}</strong></div>
              <div><span>National insurance</span><strong className="sim-figure">{formatPence(calc.nic)}</strong></div>
              <div className="it-summary-total"><span>Total</span><strong className="sim-figure">{formatPence(calc.total)}</strong></div>
            </div>
            <p className="sim-note">The calculation gives a total of {formatPence(calc.total)}. Effective rate {formatBp(calc.effectiveBp)} of total income. Income tax and NIC are reported separately because they are different charges.</p>
          </section>

          {calc.warnings.length > 0 && (
            <ul className="it-warnings">
              {calc.warnings.map((warning, index) => (
                <li key={`${warning.tone}-${index}`}>
                  <span className={`sim-badge ${warning.tone === 'warn' ? 'warn' : warning.tone === 'bad' ? 'bad' : ''}`}>{warning.tone === 'warn' ? 'Caution' : warning.tone === 'bad' ? 'Blocking' : 'Info'}</span>
                  {' '}{warning.text}
                </li>
              ))}
            </ul>
          )}

          <section className="sim-card">
            <h2>Income tax calculation, step by step</h2>
            <p className="sim-note">Every line shows the formula with the actual numbers, the amount, and the running total. The running total rises through income, falls through deductions, then rises through tax and NIC.</p>
            <div className="sim-scroll">
              <table className="sim-table it-ledger">
                <caption>Income tax calculation, step by step, England and Wales, 2026/27</caption>
                <thead>
                  <tr><th scope="col">Step and line</th><th scope="col">Working</th><th scope="col" className="num">Amount</th><th scope="col" className="num">Running total</th><th scope="col">Source</th></tr>
                </thead>
                {stages.map((stage) => (
                  <tbody key={stage}>
                    <tr className="it-stage-row"><th scope="colgroup" colSpan={5}>{stage}</th></tr>
                    {ledger.filter((line) => line.stage === stage).map((line) => (
                      <tr key={line.id} className={`it-line it-line-${line.kind}`}>
                        <td><span className="it-step">{line.step}</span> {line.label}</td>
                        <td className="it-formula">{line.formula}</td>
                        <td className="num">{formatSigned(line.amount)}</td>
                        <td className="num">{formatPence(line.running)}</td>
                        <td>{line.sourceIds.length > 0 ? line.sourceIds.map((id) => <SourceChip key={id} id={id} />) : <span className="it-derived">derived</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
            <p className="sim-cite">Each tax slice is rounded to the nearest penny, then the slices are added. HMRC calculates on the whole liability and may differ by 1p. The personal allowance is rounded up to the next whole pound (ITA 2007 s 35(3)). Gift Aid and relief-at-source pension are grossed up by 25%; a gross-up that is not a whole penny is rounded to the nearest penny.</p>
          </section>

          <section className="sim-card">
            <h2>How the taxable income stacks across the bands</h2>
            <p className="sim-note">The personal allowance sits first and is not taxed. The rest is sliced basic, higher and additional. Nil-rate slices still occupy band space. Hover or focus a segment for its own rate and tax.</p>
            <BandBar calc={calc} />
            <div className="sim-scroll">
              <table className="sim-table">
                <caption>Income in each band and the tax on those slices</caption>
                <thead><tr><th scope="col">Band</th><th scope="col" className="num">Income in band</th><th scope="col" className="num">Tax on those slices</th><th scope="col">Rate(s) applied</th></tr></thead>
                <tbody>
                  {bands.map((band) => {
                    const slices = calc.slices.filter((slice) => slice.band === band)
                    const amount = slices.reduce((sum, slice) => sum + slice.amount, 0)
                    const tax = slices.reduce((sum, slice) => sum + slice.tax, 0)
                    const rates = [...new Set(slices.map((slice) => formatBp(slice.rateBp)))]
                    return (
                      <tr key={band}>
                        <td>{band[0].toUpperCase()}{band.slice(1)} band</td>
                        <td className="num">{amount > 0 ? formatPence(amount) : '—'}</td>
                        <td className="num">{amount > 0 ? formatPence(tax) : '—'}</td>
                        <td>{rates.length > 0 ? rates.join(', ') : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sim-card">
            <h2>Marginal rate on the next £1</h2>
            <p className="sim-note">Derived from the current band position. NIC is added only where the income type attracts it.</p>
            <div className="sim-scroll">
              <table className="sim-table">
                <caption>Marginal rate on the next £1 of each income type</caption>
                <thead><tr><th scope="col">Next £1 of</th><th scope="col" className="num">Income tax</th><th scope="col" className="num">NIC</th><th scope="col" className="num">Combined</th><th scope="col">Note</th></tr></thead>
                <tbody>
                  {marginal.rows.map((row) => (
                    <tr key={row.key}>
                      <td>{row.label}</td>
                      <td className="num">{formatBp(row.incomeBp)}</td>
                      <td className="num">{formatBp(row.nicBp)}</td>
                      <td className="num"><strong>{formatBp(row.combinedBp)}</strong></td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {marginal.inTaper ? (
              <div className="it-taper-note" role="note">
                <strong>You are in the 60% taper zone.</strong> Adjusted net income is {formatPence(calc.adjustedNetIncome)}, between £100,000 and £125,140. Each extra £1 of income reduces the personal allowance by 50p, so the next £1 of non-savings income is taxed at 60%: 40% higher rate plus 20% from the lost allowance (50p × 40%). The next £1 of dividends is {formatBp(RATES.dividendUpperRate.value * 1.5)}: 35.75% × 1.5. Any NIC is additional.
              </div>
            ) : (
              <p className="sim-note">Adjusted net income is {formatPence(calc.adjustedNetIncome)}. The 60% taper zone runs from £100,000 to £125,140 of adjusted net income.</p>
            )}
            <p className="sim-note">The 60% figure is derived, not a separate statutory rate: 40% higher rate × 1.5, because half of the next £1 is lost allowance that would also have been taxed at 40%. Dividends in the taper zone are 35.75% × 1.5 = 53.625%. The percentages in this panel are derived from the verified rates in the source table.</p>
          </section>

          <section className="sim-card it-nic-card">
            <h2>National insurance is not income tax</h2>
            <p>Class 1 (employee): 8% on annual earnings between £12,570 and £50,270, and 2% above £50,270. Charged on earnings only.</p>
            <p>Class 4 (self-employed): 6% on trading profits between £12,570 and £50,270, and 2% above £50,270. Charged on profits only, not on taxable income.</p>
            <p>Class 2: £0. At or above £7,105 of profits the contributions are treated as paid; below £7,105 there is no liability unless the individual volunteers £3.65 a week.</p>
            <p>Savings interest and dividends attract no NIC. If you have both employment and a trade, Class 1 and Class 4 are charged on different income and are not alternatives.</p>
            <p className="sim-cite">Sources: <a href={SOURCES.S6.url} target="_blank" rel="noopener noreferrer">HMRC employer thresholds 2026/27</a> · <a href={SOURCES.S7.url} target="_blank" rel="noopener noreferrer">National Insurance rates and categories</a> · <a href={SOURCES.S5.url} target="_blank" rel="noopener noreferrer">Self-employed rates</a> · <a href={SOURCES.S19.url} target="_blank" rel="noopener noreferrer">SI 2026/231</a> · checked {CHECKED_LABEL}.</p>
          </section>

          <section className="sim-card">
            <h2>Where every number comes from</h2>
            <p className="sim-note">Every rate and threshold used above is listed here with its provision, source and the date it was checked. The figures are for England and Wales, 2026/27. The 2025/26 comparator and Scottish bands are not wired into this calculation.</p>
            <div className="sim-scroll">
              <table className="sim-table it-sources-table">
                <caption>Rates, thresholds and sources</caption>
                <thead><tr><th scope="col">Figure</th><th scope="col">Value</th><th scope="col">Provision</th><th scope="col">Source</th><th scope="col">Checked</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {Object.entries(RATES).map(([key, rate]) => (
                    <tr key={key}>
                      <td>{rate.label}{'note' in rate && rate.note ? <span className="it-source-note"> {rate.note}</span> : null}</td>
                      <td className="num" data-source-id={rate.sourceIds.join(' ')}>{formatRate(rate)}</td>
                      <td>{rate.provision}</td>
                      <td>{rate.sourceIds.map((id) => {
                        const source = SOURCES[id]
                        return <a key={id} className="it-source-link" href={source.url} target="_blank" rel="noopener noreferrer">{id}: {source.label}</a>
                      })}</td>
                      <td>{CHECKED_LABEL}</td>
                      <td><span className={`sim-badge ${rate.status === 'verified' ? 'good' : ''}`}>{rate.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="sim-cite">Footer: Teaching calculator. Not tax advice. Not SRA material. No data leaves this page. Rates checked {CHECKED_LABEL} ({CHECKED_ISO}).</p>
          </section>
        </main>
      </div>
    </div>
  )
}

/**
 * Compute the expected figures for an income tax simulator scenario.
 *
 * The simulator's `calculate` function cannot be imported by a plain node script, so this mirrors
 * the parts a scenario's expected row uses: the personal allowance and its taper, the three income
 * slices in order with the starting rate for savings, the personal savings allowance and the
 * dividend allowance, and Class 1 and Class 4 national insurance. It is a check, not a second
 * implementation to ship: if this and the app ever disagree, the app is right and this file is stale.
 *
 *   node scripts/scenario-expected.mjs --trading 60000
 *   node scripts/scenario-expected.mjs --employment 45000 --dividends 40000
 */
import { parseArgs } from './lib.mjs'

const RATES = {
  personalAllowance: 1_257_000,
  paTaperThreshold: 10_000_000,
  basicRateLimit: 3_770_000,
  higherRateLimit: 12_514_000,
  savingsStartingRateLimit: 500_000,
  psaBasic: 100_000,
  psaHigher: 50_000,
  psaAdditional: 0,
  dividendAllowance: 50_000,
  class1PrimaryThreshold: 1_257_000,
  class1UpperEarningsLimit: 5_027_000,
  class1Main: 800,
  class1Upper: 200,
  class4LowerProfitsLimit: 1_257_000,
  class4UpperProfitsLimit: 5_027_000,
  class4Main: 600,
  class4Upper: 200,
  dividend: { basic: 1075, higher: 3575, additional: 3935 },
  savings: { basic: 2000, higher: 4000, additional: 4500, starting: 0 },
  rates: { basic: 2000, higher: 4000, additional: 4500 },
}

const round = (pence) => Math.round(pence)
const on = (base, bp) => round(base * (bp / 10000))
const grossUp = (pence) => round(pence * 1.25)

function personalAllowanceFor(adjustedNetIncome) {
  const excess = adjustedNetIncome - RATES.paTaperThreshold
  if (excess <= 0) return RATES.personalAllowance
  const raw = RATES.personalAllowance - excess / 2
  return Math.max(0, Math.ceil(raw / 100) * 100)
}

function compute({ trading = 0, employment = 0, savings = 0, dividends = 0, pension = 0, giftAid = 0 }) {
  const nonSavings = trading + employment
  const totalIncome = nonSavings + savings + dividends
  const grossGiftAid = grossUp(giftAid)
  const grossPension = grossUp(pension)
  const adjustedNetIncome = Math.max(0, totalIncome - grossGiftAid - grossPension)
  const personalAllowance = personalAllowanceFor(adjustedNetIncome)
  const taxableIncome = Math.max(0, totalIncome - personalAllowance)
  const basicRateLimit = RATES.basicRateLimit + grossGiftAid + grossPension
  const higherRateLimit = RATES.higherRateLimit + grossGiftAid + grossPension

  let paLeft = personalAllowance
  const nonSavingsTaxable = Math.max(0, nonSavings - paLeft)
  paLeft = Math.max(0, paLeft - nonSavings)
  const savingsTaxable = Math.max(0, savings - paLeft)
  paLeft = Math.max(0, paLeft - savings)
  const dividendsTaxable = Math.max(0, dividends - paLeft)

  const startingRateAvailable = Math.max(0, RATES.savingsStartingRateLimit - nonSavingsTaxable)
  const highestBand = taxableIncome <= basicRateLimit ? 'basic' : taxableIncome <= higherRateLimit ? 'higher' : 'additional'
  const psaAvailable = highestBand === 'additional' ? RATES.psaAdditional : highestBand === 'higher' ? RATES.psaHigher : RATES.psaBasic
  const startingRateUsed = Math.min(savingsTaxable, startingRateAvailable)
  const psaUsed = Math.min(savingsTaxable - startingRateUsed, psaAvailable)
  const dividendAllowanceUsed = Math.min(dividendsTaxable, RATES.dividendAllowance)

  // The app splits each income slice by band first and then lets the nil-rate pools eat into
  // the earliest slices, so a pool's band space stays consumed. Mirror that: build the banded
  // slices, apply the pools from the front, and add the tax on what remains.
  let cursor = 0
  const build = (amount, type) => {
    const out = []
    let left = Math.max(0, amount)
    while (left > 0) {
      const limit = cursor < basicRateLimit ? basicRateLimit : cursor < higherRateLimit ? higherRateLimit : Infinity
      const take = Math.min(left, limit - cursor)
      if (take === 0) break
      const band = cursor < basicRateLimit ? 'basic' : cursor < higherRateLimit ? 'higher' : 'additional'
      out.push({ amount: take, bp: RATES[type][band] })
      cursor += take
      left -= take
    }
    return out
  }
  const applyPools = (slices, pools) => {
    const queue = pools.filter((amount) => amount > 0).map((amount) => ({ left: amount }))
    let index = 0
    let tax = 0
    for (const slice of slices) {
      let left = slice.amount
      while (left > 0 && index < queue.length) {
        if (queue[index].left <= 0) { index += 1; continue }
        const take = Math.min(left, queue[index].left)
        left -= take
        queue[index].left -= take
      }
      if (left > 0) tax += on(left, slice.bp)
    }
    return tax
  }

  const nonSavingsSlices = build(nonSavingsTaxable, 'rates')
  const savingsSlices = build(savingsTaxable, 'savings')
  const dividendSlices = build(dividendsTaxable, 'dividend')
  let incomeTax = applyPools(nonSavingsSlices, [])
  incomeTax += applyPools(savingsSlices, [startingRateUsed, psaUsed])
  incomeTax += applyPools(dividendSlices, [dividendAllowanceUsed])

  const class1 = on(Math.max(0, Math.min(employment, RATES.class1UpperEarningsLimit) - RATES.class1PrimaryThreshold), RATES.class1Main)
    + on(Math.max(0, employment - RATES.class1UpperEarningsLimit), RATES.class1Upper)
  const class4 = on(Math.max(0, Math.min(trading, RATES.class4UpperProfitsLimit) - RATES.class4LowerProfitsLimit), RATES.class4Main)
    + on(Math.max(0, trading - RATES.class4UpperProfitsLimit), RATES.class4Upper)

  return { totalIncome, personalAllowance, taxableIncome, incomeTax, class1, class4, total: incomeTax + class1 + class4 }
}

const money = (pence) => `£${(pence / 100).toFixed(2)}`

if (process.argv[1] && process.argv[1].endsWith('scenario-expected.mjs')) {
  const args = parseArgs(process.argv.slice(2))
  const inputs = {
    trading: Number(args.trading ?? 0) * 100,
    employment: Number(args.employment ?? 0) * 100,
    savings: Number(args.savings ?? 0) * 100,
    dividends: Number(args.dividends ?? 0) * 100,
    pension: Number(args.pension ?? 0) * 100,
    giftAid: Number(args.giftAid ?? 0) * 100,
  }
  const result = compute(inputs)
  for (const [key, pence] of Object.entries(result)) console.log(`${key.padEnd(18)} ${money(pence).padStart(14)}   ${pence}`)
}

export { compute }

#!/usr/bin/env node
/**
 * Figure audit: pull every money amount and percentage out of a question so a reviewer can
 * recompute them one at a time, and flag the shapes that have gone wrong in this bank before.
 *
 * The bank has already shipped three numeric defects: a Part 36 total that did not add up, an
 * income tax running total that carried the income figure into the band rows, and a question whose
 * options were figures with no working at all. This command exists to make those visible before a
 * reviewer approves, not after.
 *
 *   npm run q:figures -- --id flk1-business-law-and-practice-0002
 *   npm run q:figures -- --all
 */
import {
  PATHS,
  loadQuestions,
  parseArgs,
} from './lib.mjs'

const MONEY = /(?:£\s?)?\d[\d,]*(?:\.\d{1,2})?\s?(?:pounds?|pence)\b|£\s?\d[\d,]*(?:\.\d{1,2})?/gi
const PERCENT = /\d+(?:\.\d+)?\s?(?:%|per cent)\b/gi

function figures(text) {
  if (typeof text !== 'string') return { money: [], percent: [] }
  return {
    money: [...(text.match(MONEY) ?? [])].map((value) => value.trim()),
    percent: [...(text.match(PERCENT) ?? [])].map((value) => value.trim()),
  }
}

function numericAmount(value) {
  const cleaned = value.replace(/[^0-9.]/g, '')
  const parsed = Number.parseFloat(cleaned)
  return Number.isFinite(parsed) ? parsed : null
}

function audit(question) {
  const problems = []
  const stem = figures(question.stem)
  const reasoning = figures(question.reasoning)
  const options = question.options ?? []
  const optionFigures = options.map((option) => ({ key: option.key, ...figures(option.text) }))
  const optionMoney = optionFigures.flatMap((option) => option.money)
  const wrongMoney = Object.values(question.whyWrong ?? {}).flatMap((text) => figures(text).money)

  // A question whose options are figures must show its working, or a reviewer is checking a claim
  // rather than a calculation.
  if (optionMoney.length > 0 && reasoning.money.length === 0) {
    problems.push('options contain money amounts but the reasoning shows no working at all')
  }

  // Two amounts in the options and only one in the reasoning usually means the reasoning restates
  // the answer instead of reaching it.
  if (new Set(optionMoney).size >= 2 && new Set(reasoning.money).size < 2) {
    problems.push('options offer several figures but the reasoning contains fewer than two amounts')
  }

  // Every option figure should appear somewhere in the reasoning or the whyWrong notes, so a
  // candidate can see why it is wrong rather than only that it is.
  for (const option of optionFigures) {
    for (const amount of option.money) {
      const known = [...reasoning.money, ...wrongMoney].some(
        (other) => numericAmount(other) !== null && numericAmount(other) === numericAmount(amount),
      )
      if (!known) problems.push(`option ${option.key} figure ${amount} is not accounted for in the reasoning or whyWrong`)
    }
  }

  // A percentage in an option that appears nowhere in the reasoning is usually a rate the author
  // never justified.
  for (const option of optionFigures) {
    for (const rate of option.percent) {
      if (!reasoning.percent.includes(rate) && !wrongMoney.some((text) => text.includes(rate))) {
        problems.push(`option ${option.key} uses ${rate}, which the reasoning never mentions`)
      }
    }
  }

  // Two different totals close together are how the 49,700/50,900 error survived. Show them both.
  const totals = [...new Set(optionMoney.map(numericAmount).filter((value) => value !== null))]
  if (totals.length > 1) {
    const spread = Math.max(...totals) - Math.min(...totals)
    if (spread > 0 && spread < 1) problems.push('two option figures differ by less than one pound; check the pence')
  }

  return {
    problems,
    summary: {
      stemMoney: stem.money.length,
      optionMoney: optionMoney.length,
      reasoningMoney: reasoning.money.length,
      percentages: [...new Set([...stem.percent, ...reasoning.percent, ...optionFigures.flatMap((o) => o.percent)])],
    },
  }
}

function report(question) {
  const { problems, summary } = audit(question)
  console.log(`\n${question.id} (revision ${question.revision}) — ${question.subject}`)
  console.log(
    `  figures: ${summary.stemMoney} in the stem, ${summary.optionMoney} in the options, ${summary.reasoningMoney} in the reasoning`,
  )
  if (summary.percentages.length > 0) console.log(`  rates used: ${summary.percentages.join(', ')}`)
  console.log('  amounts in the options:')
  for (const option of question.options ?? []) {
    const { money } = figures(option.text)
    if (money.length > 0) console.log(`    ${option.key}: ${money.join(', ')}`)
  }
  console.log('  amounts in the reasoning:')
  const reasoningAmounts = figures(question.reasoning).money
  console.log(`    ${reasoningAmounts.length > 0 ? reasoningAmounts.join(', ') : '(none)'}`)
  if (problems.length === 0) {
    console.log('  ✓ no figure-audit problems')
  } else {
    console.log(`  ✕ ${problems.length} problem(s):`)
    for (const problem of problems) console.log(`    - ${problem}`)
  }
  return problems.length
}

const args = parseArgs(process.argv.slice(2))
const entries = loadQuestions()

if (args.all) {
  const numeric = entries.filter((entry) =>
    (entry.question.options ?? []).some((option) => figures(option.text).money.length > 0),
  )
  let total = 0
  for (const entry of numeric) total += report(entry.question)
  console.log(
    `\n${numeric.length} question(s) with figures in the options; ${total === 0 ? 'all accounted for' : `${total} problem(s)`}.`,
  )
  process.exit(total === 0 ? 0 : 1)
}

const id = args.id ? String(args.id) : ''
const entry = entries.find((item) => item.question.id === id)
if (!entry) {
  console.error('Usage: npm run q:figures -- --id <questionId>   (or --all)')
  console.error(`Questions with figures in the options: ${
    entries
      .filter((item) => (item.question.options ?? []).some((option) => figures(option.text).money.length > 0))
      .map((item) => item.question.id)
      .slice(0, 12)
      .join(', ')
  }`)
  process.exit(1)
}

const problems = report(entry.question)
process.exit(problems === 0 ? 0 : 1)

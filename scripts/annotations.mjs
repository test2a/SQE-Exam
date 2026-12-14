/**
 * Check the simulator annotations against the bank.
 *
 * An annotation names the option letters it explains. If it names the approved answer, or names an
 * option that does not exist, or leaves an option unexplained, the simulator would teach something
 * the question does not say. The check is deliberately offline: it reads the built simulator data and
 * the TypeScript source, so it runs in the same place as validation without a browser.
 *
 *   node scripts/annotations.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './lib.mjs'

const SOURCE = path.join(ROOT, 'src', 'lib', 'simulatorQuestions.ts')
const DATA = path.join(ROOT, 'src', 'generated', 'simulator-questions.json')

const source = fs.readFileSync(SOURCE, 'utf8')
const bank = JSON.parse(fs.readFileSync(DATA, 'utf8')).questions
const byId = new Map(bank.map((question) => [question.id, question]))

// Each annotated block begins with a quoted question id and ends at the next id or the end of NOTES.
const blockPattern = /'([a-z0-9-]+-\d{4})':\s*\{([\s\S]*?)\n  \},/g
const problems = []
let annotated = 0

for (const match of source.matchAll(blockPattern)) {
  const id = match[1]
  const body = match[2]
  const question = byId.get(id)
  if (!question) {
    problems.push(`${id}: annotation for a question not in the simulator data`)
    continue
  }
  annotated += 1
  const letters = [...body.matchAll(/^\s{4}([A-E]):\s*\{/gm)].map((entry) => entry[1])
  const expected = question.options.map((option) => option.key)
  const missing = expected.filter((key) => key !== question.answer && !letters.includes(key))
  const extra = letters.filter((key) => !expected.includes(key))
  if (letters.includes(question.answer)) problems.push(`${id}: annotates the approved answer ${question.answer}`)
  if (missing.length) problems.push(`${id}: no annotation for ${missing.join(', ')}`)
  if (extra.length) problems.push(`${id}: annotation for unknown option(s) ${extra.join(', ')}`)
}

if (annotated === 0) problems.push('no annotations found - the source layout changed and this check has stopped working')

if (problems.length) {
  console.error(`Annotation check: ${problems.length} problem(s)`)
  for (const problem of problems) console.error(`  x ${problem}`)
  process.exit(1)
}

console.log(`Annotation check: ${annotated} question(s) annotated, every wrong option explained, no annotation on an approved answer.`)

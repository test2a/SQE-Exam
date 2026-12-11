#!/usr/bin/env node
/**
 * Write one review file without hand-composing JSON.
 *
 * A reviewer on a small token budget should spend its tokens on the law, not on quoting structured
 * output. This command records a review from a few arguments and is append-only, so it cannot
 * disturb anyone else's file.
 *
 *   npm run q:review -- --id flk2-trusts-0007 --verdict approve \
 *     --reviewer agent:openrouter/nemotron-3-ultra:verifier-178 \
 *     --model openrouter/nvidia/nemotron-3-ultra-550b-a55b:free \
 *     --notes "Rule and closest distractor." --cited https://www.legislation.gov.uk/...
 *
 * Gates default to pass; pass --fail <gate[,gate]> to mark any that did not.
 * `--verdict changes-requested` and `reject` are accepted too.
 */
import fs from 'node:fs'
import path from 'node:path'
import { GATES, PATHS, VERDICTS, loadQuestions, nowIso, parseArgs, writeJson } from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const id = String(args.id ?? '')
const reviewer = String(args.reviewer ?? '')
const model = String(args.model ?? reviewer)
const verdict = String(args.verdict ?? 'approve')
const notes = String(args.notes ?? '')

if (!id || !reviewer) {
  console.error('Usage: npm run q:review -- --id <questionId> --reviewer agent:model:verifier-N [--verdict approve] [--model <provider/model>] [--notes "..."] [--fail gate1,gate2] [--cited url] [--revision N]')
  process.exit(1)
}
if (!VERDICTS.includes(verdict)) {
  console.error(`verdict must be one of ${VERDICTS.join(', ')}`)
  process.exit(1)
}
if (notes.trim().length < (verdict === 'approve' ? 40 : 20)) {
  console.error(`notes must be at least ${verdict === 'approve' ? 40 : 20} characters; you gave ${notes.trim().length}`)
  process.exit(1)
}

const entry = loadQuestions().find((item) => item.question.id === id)
if (!entry) {
  console.error(`No question with id ${id}`)
  process.exit(1)
}
const revision = args.revision ? Number(args.revision) : entry.question.revision
if (revision !== entry.question.revision) {
  console.error(
    `revision ${revision} does not match the question (${entry.question.revision}); a review of an old revision would not count`,
  )
  process.exit(1)
}

const failing = String(args.fail ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)
const unknown = failing.filter((gate) => !GATES.includes(gate))
if (unknown.length) {
  console.error(`unknown gate(s): ${unknown.join(', ')}. Gates are ${GATES.join(', ')}`)
  process.exit(1)
}
if (verdict === 'approve' && failing.length) {
  console.error('an approval must pass every gate; use --verdict changes-requested instead')
  process.exit(1)
}

const gates = Object.fromEntries(GATES.map((gate) => [gate, failing.includes(gate) ? 'fail' : 'pass']))
const cited = args.cited
  ? String(args.cited)
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean)
  : []

const slug = reviewer
  .replace(/^agent:/, '')
  .replace(/[:/]/g, '-')
  .replace(/[^a-z0-9.-]+/gi, '-')
  .toLowerCase()
const stamp = nowIso().replace(/[:.]/g, '').replace('T', 'T').replace('Z', 'Z')
const dir = path.join(PATHS.reviews, id)
fs.mkdirSync(dir, { recursive: true })
const file = path.join(dir, `${slug}-${stamp}.json`)

writeJson(file, {
  schemaVersion: 1,
  questionId: id,
  revision,
  reviewer,
  model,
  role: 'verifier',
  verdict,
  gates,
  notes: notes.trim(),
  citations: cited,
  checkedAt: nowIso(),
})

console.log(`Wrote ${file}`)
console.log(`  ${id} rev ${revision} · ${verdict} · ${failing.length ? `fails ${failing.join(', ')}` : 'all gates pass'}`)
console.log(`  Now run: npm run q:validate`)

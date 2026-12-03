#!/usr/bin/env node
import {
  GATES,
  PATHS,
  assessQuestion,
  loadDisputes,
  loadQuestions,
  loadReviews,
  parseArgs,
} from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const reviewer = args.reviewer ? String(args.reviewer) : 'agent:unnamed'
const random = Boolean(args.random)

const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()

const candidates = entries
  .filter((entry) => entry.location === 'pending')
  .map((entry) => ({ entry, result: assessQuestion(entry.question, reviews, disputes) }))
  .filter(
    ({ entry, result }) =>
      result.reviews.length < 2 &&
      result.openDisputes.length === 0 &&
      String(entry.question.createdBy ?? '').toLowerCase() !== reviewer.toLowerCase(),
  )

if (candidates.length === 0) {
  console.log('No pending question needs review.')
  console.log('Add one with: npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance')
  process.exit(0)
}

candidates.sort((a, b) => a.result.reviews.length - b.result.reviews.length)
const chosen = random
  ? candidates[Math.floor(Math.random() * candidates.length)]
  : candidates[0]

const question = chosen.entry.question
const reviewedBy = chosen.result.reviews.map((review) => review.reviewer)

console.log(`Question for review: ${question.id} (revision ${question.revision})`)
console.log(`File: ${chosen.entry.file}`)
console.log(`Already reviewed by: ${reviewedBy.length > 0 ? reviewedBy.join(', ') : 'nobody'}`)
console.log(`Reviewer identity: ${reviewer}`)
console.log('')

console.log(JSON.stringify(question, null, 2))
console.log('')
console.log('---- review template (write to questions/reviews/<questionId>/<reviewer>-<UTC>.json) ----')
console.log(
  JSON.stringify(
    {
      questionId: question.id,
      revision: question.revision,
      reviewer,
      model: 'provider/model-you-are-running',
      role: 'verifier',
      verdict: 'approve',
      gates: Object.fromEntries(GATES.map((gate) => [gate, 'pass'])),
      notes:
        'Explain what you checked, how you checked it, and the exact primary sources you opened. Minimum 40 characters.',
      citations: ['https://www.legislation.gov.uk/...'],
      checkedAt: new Date().toISOString(),
    },
    null,
    2,
  ),
)
console.log('')
console.log('Rules:')
console.log('  · Do not review a question you wrote.')
console.log('  · Every gate must be genuinely checked, not assumed.')
console.log('  · If anything is wrong, use verdict "changes-requested" or "reject" and explain precisely.')
console.log('  · Verify the law against primary sources as at the question lawAsOf date and today.')
console.log(`  · Read ${PATHS.reviews}/README.md and agents/VERIFY.md before reviewing.`)

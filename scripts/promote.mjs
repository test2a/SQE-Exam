#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {
  PATHS,
  assessQuestion,
  buildTaxonomyIndex,
  loadDisputes,
  loadQuestions,
  loadReviews,
  loadTaxonomy,
  nowIso,
  parseArgs,
  validateQuestion,
  writeJson,
} from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const dryRun = Boolean(args['dry-run'])

const taxonomy = loadTaxonomy()
const index = buildTaxonomyIndex(taxonomy)
const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()
const allQuestions = entries.map((entry) => entry)

let promoted = 0
let blocked = 0

for (const entry of entries.filter((item) => item.location === 'pending')) {
  const question = entry.question
  const result = assessQuestion(question, reviews, disputes)
  if (!result.eligible) {
    blocked += 1
    continue
  }

  const { errors } = validateQuestion(question, {
    subjectIndex: index.subjects,
    topicIndex: index.topics,
    allQuestions,
    // Validate in the state it is in now (pending). The entry itself is in
    // `allQuestions`, so validating as "verified" would flag the pending copy
    // as a duplicate and the pending status as wrong.
    location: 'pending',
  })
  if (errors.length > 0) {
    blocked += 1
    console.log(`✕ ${question.id} passed review but fails validation:`)
    for (const error of errors) console.log(`    ${error}`)
    continue
  }

  const verified = {
    ...question,
    status: 'verified',
    verifiedAt: nowIso(),
    verification: {
      approvals: result.approvals.length,
      reviewers: result.approvals.map((review) => review.reviewer),
      lawCheckedAt:
        result.approvals
          .map((review) => review.checkedAt)
          .filter(Boolean)
          .sort()
          .at(-1) ?? null,
      disputesResolved: result.disputes.filter((dispute) => dispute.dispute.status === 'resolved').length,
    },
  }

  console.log(
    `${dryRun ? 'would promote' : 'promoting'} ${question.id} rev ${question.revision} — ${result.approvals.length} approvals`,
  )

  if (!dryRun) {
    const target = path.join(PATHS.verified, `${question.id}.json`)
    if (fs.existsSync(target)) {
      console.log(`  ! replacing existing verified file ${path.basename(target)}`)
    }
    writeJson(target, verified)
    fs.rmSync(entry.file)
    promoted += 1
  }
}

if (promoted === 0 && !dryRun) {
  console.log(`No questions promoted. ${blocked} pending question(s) did not meet the gate.`)
  console.log('Gate: two approvals from distinct reviewers on the current revision, all six gates pass,')
  console.log('no blocking review and no open dispute. See agents/VERIFY.md.')
} else if (promoted > 0) {
  console.log(`\nPromoted ${promoted} question(s). Now run: npm run data && npm run build`)
}

if (dryRun) {
  console.log('\nDry run — nothing was written.')
}

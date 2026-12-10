#!/usr/bin/env node
import path from 'node:path'
import {
  GATES,
  PATHS,
  assessQuestion,
  buildTaxonomyIndex,
  latestReviewsFor,
  loadDisputes,
  loadQuestions,
  loadReviews,
  loadTaxonomy,
  validateQuestion,
  validateReview,
} from './lib.mjs'

const taxonomy = loadTaxonomy()
const index = buildTaxonomyIndex(taxonomy)
const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()

const allQuestions = entries.map((entry) => entry)
const questionById = new Map(entries.map((entry) => [entry.question.id, entry.question]))

let errorCount = 0
let warningCount = 0
const errorsByTarget = []

function report(target, errors, warnings) {
  if (errors.length === 0 && warnings.length === 0) return
  errorsByTarget.push({ target, errors, warnings })
  errorCount += errors.length
  warningCount += warnings.length
}

for (const entry of entries) {
  const { errors, warnings } = validateQuestion(entry.question, {
    subjectIndex: index.subjects,
    topicIndex: index.topics,
    allQuestions,
    location: entry.location,
  })
  const fileId = path.basename(entry.file, '.json')
  if (entry.question.id && fileId !== entry.question.id) {
    errors.push(`filename should be ${entry.question.id}.json, found ${path.basename(entry.file)}`)
  }
  if (entry.question.status !== entry.location) {
    // pending files may omit status; verified files may not
    if (entry.location === 'verified' && entry.question.status !== 'verified') {
      errors.push('verified questions must have status "verified"')
    } else if (entry.location === 'pending' && entry.question.status && entry.question.status !== 'pending') {
      errors.push('pending questions must have status "pending"')
    }
  }
  report(`questions/${entry.location}/${path.basename(entry.file)}`, errors, warnings)
}

const reviewGroups = new Map()
for (const entry of reviews) {
  const { errors, warnings } = validateReview(entry.review, { questionById })
  const key = `${entry.review.questionId}@${entry.review.revision}:${entry.review.reviewer}`
  if (reviewGroups.has(key)) {
    warnings.push('another review by this reviewer targets the same revision; the latest one counts')
  }
  reviewGroups.set(key, true)
  report(entry.file, errors, warnings)
}

for (const entry of disputes) {
  const d = entry.dispute
  const errors = []
  const warnings = []
  if (!d.questionId || !questionById.has(d.questionId)) errors.push('dispute references an unknown question')
  if (!['open', 'resolved', 'withdrawn'].includes(d.status)) errors.push('status must be open, resolved or withdrawn')
  if (d.status === 'resolved') {
    if (!d.resolution) errors.push('a resolved dispute needs a resolution object')
    else {
      if (!['keep', 'amend', 'reject'].includes(d.resolution.action)) {
        errors.push('resolution.action must be keep, amend or reject')
      }
      if (!d.resolution.summary) errors.push('resolution.summary is required')
      if (!d.resolution.decidedBy) errors.push('resolution.decidedBy is required')
      if (!d.resolution.decidedAt || Number.isNaN(Date.parse(d.resolution.decidedAt))) {
        errors.push('resolution.decidedAt must be an ISO timestamp')
      }
    }
  }
  if (d.issue !== undefined && d.issue !== null && !Number.isInteger(d.issue)) {
    errors.push('issue must be a GitHub issue number or null')
  }
  report(`questions/disputes/${path.basename(entry.file)}`, errors, warnings)
}

// Per-subject answer-key balance across the verified bank.
const verified = entries.filter((entry) => entry.location === 'verified').map((entry) => entry.question)
const bySubject = new Map()
for (const q of verified) {
  const key = `${q.flk}/${q.subject}`
  const bucket = bySubject.get(key) ?? { A: 0, B: 0, C: 0, D: 0, E: 0, total: 0 }
  bucket[q.answer] = (bucket[q.answer] ?? 0) + 1
  bucket.total += 1
  bySubject.set(key, bucket)
}
for (const [key, bucket] of bySubject) {
  if (bucket.total < 8) continue
  const highest = Math.max(...'ABCDE'.split('').map((letter) => bucket[letter] ?? 0))
  if (highest / bucket.total > 0.45) {
    const warning = `answer keys are unbalanced (${highest}/${bucket.total} on one letter)`
    report(`bank/${key}`, [], [warning])
  }
}

const ready = []
for (const entry of entries.filter((item) => item.location === 'pending')) {
  const result = assessQuestion(entry.question, reviews, disputes)
  if (result.eligible) ready.push(entry.question)
}

const openDisputes = disputes.filter((entry) => entry.dispute.status === 'open')
const pending = entries.filter((entry) => entry.location === 'pending')

console.log('SQE Exam — question bank validation')
console.log(
  `  pending ${pending.length} · verified ${verified.length} · reviews ${reviews.length} · disputes ${disputes.length} (${openDisputes.length} open)`,
)
console.log('')

for (const { target, errors, warnings } of errorsByTarget) {
  console.log(target)
  for (const error of errors) console.log(`  ✕ ${error}`)
  for (const warning of warnings) console.log(`  ! ${warning}`)
  console.log('')
}

if (ready.length > 0) {
  console.log(`Ready to promote (${ready.length}):`)
  for (const question of ready) {
    const result = assessQuestion(question, reviews, disputes)
    console.log(`  ✓ ${question.id} rev ${question.revision} — ${result.approvals.length} approvals`)
  }
  console.log('')
}

// Per-question review progress, compact.
const inFlight = pending
  .map((entry) => ({ entry, result: assessQuestion(entry.question, reviews, disputes) }))
  .filter(({ result }) => !result.eligible && result.reviews.length > 0)
if (inFlight.length > 0) {
  console.log('In review:')
  for (const { entry, result } of inFlight) {
    const gates = result.reviews
      .map((review) => `${review.verdict}:${GATES.filter((gate) => review.gates?.[gate] !== 'pass').length} fail`)
      .join(', ')
    console.log(
      `  · ${entry.question.id} rev ${entry.question.revision} — ${result.approvals.length} approval(s), ${result.blocking.length} blocking (${gates})`,
    )
    const families = [
      ...new Set(
        result.approvals.map(
          (review) =>
            String(review.model || review.reviewer)
              .replace(/^agent:/, '')
              .split(/[/:]/)
              .filter(Boolean)
              .slice(-1)[0] || '?',
        ),
      ),
    ]
    if (result.approvals.length >= 2 && families.length < 2) {
      console.log(`    ! all approvals come from the ${families[0]} family; two families are required`)
    }
  }
  console.log('')
}

if (errorCount > 0) {
  console.error(`${errorCount} error(s), ${warningCount} warning(s). Fix errors before promoting.`)
  process.exit(1)
}

console.log(`${warningCount} warning(s), 0 errors. ${ready.length} question(s) ready to promote.`)

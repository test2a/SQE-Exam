#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {
  PATHS,
  approvalIsIndependent,
  bankFingerprint,
  buildTaxonomyIndex,
  loadDisputes,
  loadQuestions,
  loadReviews,
  loadTaxonomy,
  validateQuestion,
  writeJson,
} from './lib.mjs'

const taxonomy = loadTaxonomy()
const index = buildTaxonomyIndex(taxonomy)
const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()

const verified = entries.filter((entry) => entry.location === 'verified')
const problems = []

for (const entry of verified) {
  const { errors } = validateQuestion(entry.question, {
    subjectIndex: index.subjects,
    topicIndex: index.topics,
    allQuestions: entries,
    location: 'verified',
  })
  for (const error of errors) problems.push(`${entry.question.id}: ${error}`)
}

const ids = new Set()
for (const entry of verified) {
  if (ids.has(entry.question.id)) problems.push(`duplicate verified id ${entry.question.id}`)
  ids.add(entry.question.id)
}

if (problems.length > 0) {
  console.error('Refusing to build: the verified bank is invalid.')
  for (const problem of problems) console.error(`  ✕ ${problem}`)
  console.error('Run npm run q:validate for the full report.')
  process.exit(1)
}

const questions = verified
  .map((entry) => {
    const question = entry.question
    const approvals = reviews
      .filter(
        (review) =>
          review.review.questionId === question.id &&
          review.review.revision === question.revision &&
          review.review.verdict === 'approve',
      )
      .map((review) => review.review)
      .sort((a, b) => String(b.checkedAt).localeCompare(String(a.checkedAt)))
    // Reviews written before the cross-model rule existed still count, but the app must not show
    // them as independent. This flag tells the reader how strong the review really was.
    const independent = approvals.filter((review) => approvalIsIndependent(question, review))
    const crossModelApprovals =
      question.optionsStandard === 4 ? null : independent.length >= 2
    const disputeCount = disputes.filter(
      (dispute) => dispute.dispute.questionId === question.id && dispute.dispute.status === 'resolved',
    ).length

    return {
      ...question,
      status: 'verified',
      verification: {
        approvals: Math.max(2, approvals.length),
        reviewers: [...new Set(approvals.map((review) => review.reviewer))],
        crossModelApprovals,
        lawCheckedAt: approvals.map((review) => review.checkedAt).sort().at(-1) ?? null,
        disputesResolved: disputeCount,
      },
    }
  })
  .sort((a, b) => {
    if (a.flk !== b.flk) return a.flk.localeCompare(b.flk)
    if (a.subject !== b.subject) return a.subject.localeCompare(b.subject)
    return a.id.localeCompare(b.id)
  })

const lastVerifiedAt = questions
  .map((question) => question.verifiedAt)
  .filter(Boolean)
  .sort()
  .at(-1)

const generatedAt =
  verified
    .map((entry) => {
      try {
        return fs.statSync(entry.file).mtime.toISOString()
      } catch {
        return ''
      }
    })
    .filter(Boolean)
    .sort()
    .at(-1) ?? new Date(0).toISOString()

fs.mkdirSync(PATHS.generated, { recursive: true })
writeJson(path.join(PATHS.generated, 'taxonomy.json'), taxonomy)
writeJson(path.join(PATHS.generated, 'questions.json'), {
  bankVersion: bankFingerprint(questions),
  generatedAt,
  lastVerifiedAt: lastVerifiedAt ?? null,
  questions,
})

// The simulators may show a question before it is verified, so that a scenario can be practised
// while its question is still in review. Each entry carries the flag, and the UI labels it. This
// file is not the bank: the app's quiz only ever reads questions.json.
writeJson(path.join(PATHS.generated, 'simulator-questions.json'), {
  generatedAt,
  questions: entries
    .map((entry) => ({
      id: entry.question.id,
      verified: entry.location === 'verified',
      stem: entry.question.stem,
      options: entry.question.options,
      answer: entry.question.answer,
      reasoning: entry.question.reasoning,
      whyWrong: entry.question.whyWrong ?? {},
      lawAsOf: entry.question.lawAsOf,
    }))
    .sort((a, b) => a.id.localeCompare(b.id)),
})

const byFlk = questions.reduce((acc, question) => {
  acc[question.flk] = (acc[question.flk] ?? 0) + 1
  return acc
}, {})

console.log(
  `Built question bank: ${questions.length} verified (${Object.entries(byFlk)
    .map(([flk, count]) => `${flk} ${count}`)
    .join(' · ') || 'none'}) · version ${bankFingerprint(questions)}`,
)
if (questions.length === 0) {
  console.log('The bank is empty. The app will show an empty state until questions are promoted.')
}

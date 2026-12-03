#!/usr/bin/env node
import {
  assessQuestion,
  buildTaxonomyIndex,
  loadDisputes,
  loadQuestions,
  loadReviews,
  loadTaxonomy,
} from './lib.mjs'

const taxonomy = loadTaxonomy()
const index = buildTaxonomyIndex(taxonomy)
const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()

const verified = entries.filter((entry) => entry.location === 'verified')
const pending = entries.filter((entry) => entry.location === 'pending')

const bySubject = new Map()
for (const entry of verified) {
  const key = `${entry.question.flk}/${entry.question.subject}`
  bySubject.set(key, (bySubject.get(key) ?? 0) + 1)
}

const byTopic = new Map()
for (const entry of verified) {
  for (const topic of entry.question.topics) {
    const key = `${entry.question.flk}/${entry.question.subject}/${topic}`
    byTopic.set(key, (byTopic.get(key) ?? 0) + 1)
  }
}

console.log('SQE Exam — question bank')
console.log(`  ${verified.length} verified · ${pending.length} pending · ${reviews.length} reviews`)
console.log('')

for (const flk of taxonomy.flks) {
  const total = flk.subjects.reduce(
    (sum, subject) => sum + (bySubject.get(`${flk.id}/${subject.id}`) ?? 0),
    0,
  )
  console.log(`${flk.name} — ${total} verified`)
  for (const subject of flk.subjects) {
    const count = bySubject.get(`${flk.id}/${subject.id}`) ?? 0
    const coveredTopics = subject.topics.filter(
      (topic) => (byTopic.get(`${flk.id}/${subject.id}/${topic.id}`) ?? 0) > 0,
    ).length
    const bar = '█'.repeat(Math.min(30, count))
    console.log(
      `  ${String(count).padStart(4)}  ${subject.name.padEnd(44)} ${coveredTopics}/${subject.topics.length} topics ${bar}`,
    )
  }
  console.log('')
}

const emptyTopics = []
for (const flk of taxonomy.flks) {
  for (const subject of flk.subjects) {
    for (const topic of subject.topics) {
      if (!byTopic.has(`${flk.id}/${subject.id}/${topic.id}`)) {
        emptyTopics.push(`${flk.id}/${subject.id}/${topic.id}`)
      }
    }
  }
}

console.log(
  `Coverage: ${byTopic.size} of ${emptyTopics.length + byTopic.size} topics have at least one verified question.`,
)
if (emptyTopics.length > 0 && process.argv.includes('--topics')) {
  console.log('\nTopics with no verified question:')
  for (const topic of emptyTopics) console.log(`  · ${topic}`)
}

if (pending.length > 0) {
  console.log('\nPending queue:')
  for (const entry of pending) {
    const result = assessQuestion(entry.question, reviews, disputes)
    console.log(
      `  · ${entry.question.id} rev ${entry.question.revision} — ${result.approvals.length}/2 approvals` +
        `${result.blocking.length ? `, ${result.blocking.length} blocking` : ''}${
          result.openDisputes.length ? `, ${result.openDisputes.length} open dispute(s)` : ''
        }`,
    )
  }
}

const open = disputes.filter((entry) => entry.dispute.status === 'open')
if (open.length > 0) {
  console.log('\nOpen disputes:')
  for (const entry of open) {
    console.log(`  · ${entry.dispute.questionId} — issue #${entry.dispute.issue ?? 'not filed'}`)
  }
}

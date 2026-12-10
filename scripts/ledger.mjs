#!/usr/bin/env node
/**
 * Verification ledger: which model families have approved each question on its current revision.
 *
 * The daily free-model pass exists to give verified questions a second opinion from a family that
 * has never looked at them. Without a record, every run would re-check work already done and burn
 * a small daily quota on questions that are already settled. This command answers two questions:
 *
 *   npm run q:ledger                 what still needs a family, and what is already covered
 *   npm run q:ledger -- --next 6     the six questions to review next (oldest coverage first)
 *   npm run q:ledger -- --json       machine-readable, for a scheduled task's check hook
 *
 * It reads the reviews on disk, so it needs no separate state file and cannot drift from them.
 */
import {
  assessQuestion,
  familyOf,
  loadDisputes,
  loadQuestions,
  loadReviews,
  parseArgs,
  writeJson,
} from './lib.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { PATHS } from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const asJson = Boolean(args.json)
const nextCount = args.next ? Number(args.next) : 0

const entries = loadQuestions()
const reviews = loadReviews()
const disputes = loadDisputes()

/** Families whose reviews count for a question: the author's own family never does. */
function familiesFor(question, approvals) {
  const author = familyOf(question.createdBy)
  const families = new Set()
  for (const review of approvals) {
    const family = familyOf(review.model || review.reviewer)
    if (family && family !== author) families.add(family)
  }
  return { author, families: [...families].sort() }
}

const rows = []
for (const entry of entries) {
  if (entry.location === 'rejected') continue
  const question = entry.question
  const result = assessQuestion(question, reviews, disputes)
  const { author, families } = familiesFor(question, result.approvals)
  const checkedAt = result.approvals
    .map((review) => review.checkedAt)
    .filter(Boolean)
    .sort()
    .at(-1)
  rows.push({
    id: question.id,
    location: entry.location,
    revision: question.revision,
    flk: question.flk,
    subject: question.subject,
    author,
    families,
    crossFamily: families.length >= 2,
    openDisputes: result.openDisputes.length,
    eligible: result.eligible,
    lastApproval: checkedAt ?? null,
  })
}

const needs = rows.filter((row) => !row.crossFamily && row.openDisputes === 0)
// Oldest coverage first, so a run works through the backlog in a stable order.
needs.sort((a, b) => String(a.lastApproval ?? '').localeCompare(String(b.lastApproval ?? '')))

if (asJson) {
  console.log(
    JSON.stringify(
      { generatedAt: new Date().toISOString(), needs: needs.length, rows: needs.slice(0, nextCount || needs.length) },
      null,
      2,
    ),
  )
  process.exit(0)
}

if (nextCount > 0) {
  for (const row of needs.slice(0, nextCount)) {
    console.log(`${row.location.padEnd(8)} ${row.id}  (author ${row.author}; have ${row.families.join(', ') || 'none'})`)
  }
  process.exit(0)
}

const byFamily = {}
for (const row of rows) (byFamily[row.author] ??= []).push(row)
console.log(`Questions: ${rows.length}`)
for (const [author, list] of Object.entries(byFamily)) {
  const covered = list.filter((row) => row.crossFamily).length
  console.log(`  author ${author.padEnd(20)} ${covered}/${list.length} have two families`)
}
console.log(`\nStill needing a second family: ${needs.length}`)
for (const row of needs) {
  console.log(
    `  ${row.location.padEnd(8)} ${row.id.padEnd(50)} author ${String(row.author).padEnd(18)} have ${row.families.join(', ') || 'none'}`,
  )
}

// Keep a small, readable snapshot for the scheduled task and for anyone reading the repo.
const snapshot = path.join(PATHS.data ?? 'data', 'verification-ledger.json')
try {
  writeJson(snapshot, {
    generatedAt: new Date().toISOString(),
    needs: needs.length,
    rows: rows.map(({ id, location, revision, author, families, crossFamily, lastApproval }) => ({
      id,
      location,
      revision,
      author,
      families,
      crossFamily,
      lastApproval,
    })),
  })
  console.log(`\nWrote ${snapshot}`)
} catch (error) {
  console.log(`\nCould not write ${snapshot}: ${error.message}`)
}

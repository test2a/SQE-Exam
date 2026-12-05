#!/usr/bin/env node
/**
 * The settled-rules register.
 *
 * A rule is a short, source-backed statement of law that a question has already had to prove. The
 * register exists so that an author starting on a new topic does not re-research, and so that a
 * reviewer does not re-verify, a proposition that several agents have already confirmed.
 *
 * Nothing here is trusted because it was written down. A rule is only `accepted` when at least two
 * distinct reviewers have confirmed it, at least one of them cited the authority itself, and at
 * least one comes from a different model family from the agent that asserted the rule.
 *
 * Files, all append-only:
 *
 *   rules/<ruleId>.json                                  the proposed rule, written by one agent
 *   rules/confirmations/<ruleId>/<agent-slug>-<ts>.json   a confirmation or denial, one per agent
 *
 *   npm run q:rules                 rebuild data/rules.json and print the summary
 *   npm run q:rules:index -- --subject contract [--topic formation-offer-and-acceptance]
 *   npm run q:rules:stale [-- --days 180]
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  ROOT,
  familyOf,
  loadQuestions,
  loadReviews,
  nowIso,
  parseArgs,
  writeJson,
} from './lib.mjs'

const RULES_DIR = path.join(ROOT, 'rules')
const CONFIRM_DIR = path.join(RULES_DIR, 'confirmations')
const OUT = path.join(ROOT, 'data', 'rules.json')

const ROLES = ['author', 'reviewer', 'rule-check']
const VERDICTS = ['confirm', 'deny']

function listJson(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join(dir, name))
    .sort()
}

function loadRules() {
  return listJson(RULES_DIR).map((file) => ({ file, rule: JSON.parse(fs.readFileSync(file, 'utf8')) }))
}

function loadConfirmations() {
  const out = new Map()
  if (!fs.existsSync(CONFIRM_DIR)) return out
  for (const dir of fs.readdirSync(CONFIRM_DIR)) {
    const full = path.join(CONFIRM_DIR, dir)
    if (!fs.statSync(full).isDirectory()) continue
    const list = []
    for (const file of listJson(full)) list.push({ file, entry: JSON.parse(fs.readFileSync(file, 'utf8')) })
    out.set(dir, list.sort((a, b) => String(a.entry.checkedAt).localeCompare(String(b.entry.checkedAt))))
  }
  return out
}

/** Same rule as latestReviewsFor: the latest claim by one agent wins. */
function latestPerAgent(entries) {
  const byAgent = new Map()
  for (const item of entries) {
    const key = String(item.entry.agent).toLowerCase()
    const previous = byAgent.get(key)
    if (!previous || Date.parse(item.entry.checkedAt) >= Date.parse(previous.entry.checkedAt)) {
      byAgent.set(key, item)
    }
  }
  return [...byAgent.values()]
}

function citedAuthority(review, rule) {
  const cites = (review.citations ?? []).map((url) => String(url))
  return rule.authorities.some((authority) => {
    if (!authority.url) return false
    return cites.some((cite) => {
      if (cite === authority.url) return true
      try {
        const target = new URL(authority.url)
        return (
          new URL(cite).hostname === target.hostname &&
          target.pathname.length > 4 &&
          new URL(cite).pathname.startsWith(target.pathname)
        )
      } catch {
        return false
      }
    })
  })
}

/** Confirmations implied by a review that approved a question asserting this rule. */
function confirmationsFromReviews(rule, reviews, questionById) {
  const out = []
  for (const questionId of rule.evidence ?? []) {
    const question = questionById.get(questionId)
    if (!question) continue
    for (const { review } of reviews) {
      if (review.questionId !== questionId) continue
      if (review.revision !== question.revision) continue
      if (review.verdict !== 'approve') continue
      out.push({
        ruleId: rule.id,
        agent: review.reviewer,
        model: review.model ?? '',
        role: 'reviewer',
        verdict: 'confirm',
        questionId,
        checkedAt: review.checkedAt,
        citedAuthority: citedAuthority(review, rule),
        source: 'review',
        note: `approved the question that asserts this rule on revision ${review.revision}`,
      })
    }
  }
  return out
}

function assess(rule, entries) {
  const latest = latestPerAgent(entries)
  const denies = latest.filter((item) => item.entry.verdict === 'deny')
  const confirms = latest.filter((item) => item.entry.verdict === 'confirm')
  const reviewers = confirms.filter((item) => item.entry.role !== 'author')
  const assertFamily = familyOf(rule.assertedBy)
  const families = new Set(reviewers.map((item) => familyOf(item.entry.model || item.entry.agent)))
  const independent = reviewers.filter((item) => familyOf(item.entry.model || item.entry.agent) !== assertFamily)
  const citedBy = reviewers.filter((item) => item.entry.citedAuthority)

  let status = 'pending'
  if (denies.length > 0) status = 'disputed'
  else if (reviewers.length >= 2 && independent.length >= 1 && citedBy.length >= 1) status = 'accepted'

  const latestAt = confirms.map((item) => String(item.entry.checkedAt)).sort().at(-1) ?? null
  const ageDays = latestAt ? Math.floor((Date.now() - Date.parse(latestAt)) / 86_400_000) : null

  return {
    status,
    reviewerCount: reviewers.length,
    independentCount: independent.length,
    citingCount: citedBy.length,
    families: [...families].filter(Boolean).sort(),
    lastConfirmedAt: latestAt,
    ageDays,
    deniedBy: denies.map((item) => item.entry.agent),
  }
}

function build() {
  const questions = loadQuestions()
  const reviews = loadReviews()
  const questionById = new Map(questions.map((entry) => [entry.question.id, entry.question]))
  const confirmations = loadConfirmations()

  const rules = loadRules().map(({ rule }) => {
    const implied = confirmationsFromReviews(rule, reviews, questionById)
    const explicit = confirmations.get(rule.id) ?? []
    const explicitAgents = new Set(explicit.map((item) => String(item.entry.agent).toLowerCase()))
    // A written confirmation overrides the implication of the same agent's approval.
    const merged = [...implied.filter((item) => !explicitAgents.has(String(item.agent).toLowerCase())).map((item) => ({ entry: item }))]
    for (const item of explicit) merged.push({ entry: item.entry })
    const assessment = assess(rule, merged)
    return {
      ...rule,
      ...assessment,
      confirmations: merged
        .map(({ entry }) => ({
          agent: entry.agent,
          model: entry.model ?? '',
          family: familyOf(entry.model || entry.agent),
          role: entry.role,
          verdict: entry.verdict,
          questionId: entry.questionId ?? null,
          citedAuthority: Boolean(entry.citedAuthority),
          checkedAt: entry.checkedAt,
          source: entry.source,
        }))
        .sort((a, b) => String(a.checkedAt).localeCompare(String(b.checkedAt))),
    }
  })

  const counts = rules.reduce((acc, rule) => {
    acc[rule.status] = (acc[rule.status] ?? 0) + 1
    return acc
  }, {})

  writeJson(OUT, { generatedAt: nowIso(), counts, rules })

  // Fail loudly on wiring mistakes, but never on a rule simply being unproven.
  const problems = []
  const seen = new Set()
  for (const { file, rule } of loadRules()) {
    if (!rule.id) problems.push(`${path.basename(file)}: missing id`)
    if (seen.has(rule.id)) problems.push(`${path.basename(file)}: duplicate id ${rule.id}`)
    seen.add(rule.id)
    if (!rule.statement || rule.statement.length < 40) problems.push(`${rule.id}: statement is too short`)
    if (!Array.isArray(rule.authorities) || rule.authorities.length === 0) {
      problems.push(`${rule.id}: needs at least one authority`)
    }
    for (const authority of rule.authorities ?? []) {
      if (!authority.cite) problems.push(`${rule.id}: an authority has no cite`)
      if (authority.url && !/^https:\/\//.test(authority.url)) problems.push(`${rule.id}: authority url must be https`)
    }
    if (!Array.isArray(rule.evidence) || rule.evidence.length === 0) {
      problems.push(`${rule.id}: needs at least one evidence question`)
    }
    for (const id of rule.evidence ?? []) {
      if (!questionById.has(id)) problems.push(`${rule.id}: evidence question ${id} does not exist`)
    }
    if (!rule.assertedBy) problems.push(`${rule.id}: missing assertedBy`)
  }
  for (const [ruleId, entries] of confirmations.entries()) {
    if (!seen.has(ruleId)) problems.push(`confirmations for unknown rule ${ruleId}`)
    for (const { file, entry } of entries) {
      if (!VERDICTS.includes(entry.verdict)) problems.push(`${path.basename(file)}: verdict must be confirm or deny`)
      if (!ROLES.includes(entry.role)) problems.push(`${path.basename(file)}: role must be one of ${ROLES.join(', ')}`)
      if (!entry.agent) problems.push(`${path.basename(file)}: missing agent`)
      if (!entry.checkedAt || Number.isNaN(Date.parse(entry.checkedAt))) {
        problems.push(`${path.basename(file)}: checkedAt must be an ISO timestamp`)
      }
    }
  }

  return { rules, counts, problems }
}

function index(args) {
  const subject = args.subject ? String(args.subject) : null
  const topic = args.topic ? String(args.topic) : null
  const flk = args.flk ? String(args.flk).toUpperCase() : null
  const { rules } = build()
  const selected = rules.filter((rule) => {
    if (rule.status !== 'accepted') return false
    if (flk && rule.flk !== flk) return false
    if (subject && rule.subject !== subject) return false
    if (topic && !(rule.topics ?? []).includes(topic)) return false
    return true
  })
  if (selected.length === 0) {
    console.log('No accepted rules match. Research the point from primary sources and add one.')
    return
  }
  for (const rule of selected) {
    console.log(`- ${rule.statement}`)
    console.log(`  Authority: ${rule.authorities.map((a) => a.cite).join('; ')}`)
    console.log(
      `  Confirmed by ${rule.reviewerCount} reviewers (${rule.families.join(', ')}), last ${rule.lastConfirmedAt?.slice(0, 10)}; evidence ${rule.evidence.join(', ')}`,
    )
  }
}

function stale(args) {
  const days = Number(args.days ?? 180)
  const { rules } = build()
  const list = rules.filter((rule) => rule.ageDays === null || rule.ageDays > days)
  if (list.length === 0) {
    console.log(`Every rule has been confirmed within ${days} days.`)
    return
  }
  console.log(`${list.length} rule(s) not confirmed within ${days} days:`)
  for (const rule of list) {
    const age = rule.ageDays === null ? 'never confirmed' : `${rule.ageDays} days old`
    console.log(`- ${rule.id} (${rule.subject}, ${rule.status}, ${age})`)
  }
}

const args = parseArgs(process.argv.slice(2))
const command = String(args.command ?? 'build')

if (command === 'index') {
  index(args)
} else if (command === 'stale') {
  stale(args)
} else {
  const { counts, problems } = build()
  const summary = Object.entries(counts)
    .map(([status, count]) => `${status} ${count}`)
    .join(' · ')
  console.log(`Rules register: ${summary || 'empty'}`)
  console.log(`Wrote data/rules.json`)
  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s):`)
    for (const problem of problems) console.error(`  ✕ ${problem}`)
    process.exit(1)
  }
  console.log('No wiring problems. A rule is accepted only on two reviewer confirmations, at least one')
  console.log('citing the authority, and at least one from a family other than the asserting agent.')
}

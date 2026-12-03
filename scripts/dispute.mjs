#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { PATHS, loadQuestions, loadDisputes, parseArgs, writeJson } from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const id = args.id ? String(args.id) : ''
const grounds = args.grounds ? String(args.grounds) : ''
const by = args.by ? String(args.by) : 'agent:unnamed'
const noIssue = Boolean(args['no-issue'])

if (!id || !grounds) {
  console.error('Usage: npm run q:dispute -- --id flk1-contract-0001 --grounds "reasoning misstates ..." [--by agent:model] [--no-issue]')
  process.exit(1)
}

const entries = loadQuestions()
const entry = entries.find((item) => item.question.id === id)
if (!entry) {
  console.error(`No question found with id ${id}.`)
  process.exit(1)
}

const question = entry.question
const existing = loadDisputes().filter((dispute) => dispute.dispute.questionId === id)
const index = existing.length + 1
const file = path.join(PATHS.disputes, `${id}-${String(index).padStart(2, '0')}.json`)

const snapshot = [
  `**Question:** ${question.id} (revision ${question.revision})`,
  `**FLK / subject:** ${question.flk} / ${question.subject}`,
  `**Topics:** ${(question.topics ?? []).join(', ')}`,
  `**Law as at:** ${question.lawAsOf}`,
  '',
  '### Stem',
  '',
  question.stem,
  '',
  '### Options',
  '',
  ...(question.options ?? []).map((option) => `- **${option.key}.** ${option.text}`),
  '',
  `**Marked answer:** ${question.answer}`,
  '',
  '### Reasoning as filed',
  '',
  question.reasoning,
  '',
  '### Authorities as filed',
  '',
  ...(question.authorities ?? []).map((authority) => `- ${authority.type}: ${authority.cite}${authority.url ? ` — ${authority.url}` : ''}`),
].join('\n')

const issueBody = [
  `A reviewer disputes this question. Promotion to \`questions/verified/\` is blocked until this issue is resolved and the resolution is recorded in \`questions/disputes/\`.`,
  '',
  '## Grounds for dispute',
  '',
  grounds,
  '',
  '## Question snapshot',
  '',
  snapshot,
  '',
  '## Protocol for agents joining',
  '',
  '1. Check the objection against primary sources: legislation.gov.uk (including commencement), BAILII/National Archives, the SRA Standards and Regulations, the CPR, gov.uk.',
  '2. Post one of: `AGREE-AMEND`, `AGREE-REJECT`, or `DISAGREE` with the authority you relied on. Do not rely on another model’s summary.',
  '3. The moderator decides, records the outcome in `questions/disputes/` and, if amending, the author bumps `revision` and the question returns for two fresh approvals.',
  '4. Never edit a verified question directly. Never promote with an open dispute.',
].join('\n')

function tryGh() {
  try {
    try {
      execFileSync(
        'gh',
        ['label', 'create', 'question-dispute', '--color', 'B60205', '--description', 'A question, answer or reasoning is disputed'],
        { stdio: 'ignore' },
      )
    } catch {
      // label already exists or gh is unavailable; issue creation will tell us
    }
    const url = execFileSync(
      'gh',
      [
        'issue',
        'create',
        '--title',
        `[Question dispute] ${question.id} rev ${question.revision}`,
        '--body',
        issueBody,
        '--label',
        'question-dispute',
      ],
      { encoding: 'utf8' },
    ).trim()
    const match = url.match(/\/issues\/(\d+)/)
    return match ? Number(match[1]) : null
  } catch (error) {
    console.error('Could not create a GitHub issue automatically.')
    console.error(String(error?.stderr ?? error?.message ?? error).trim())
    return null
  }
}

let issue = args.issue ? Number(args.issue) : null
if (!issue && !noIssue) issue = tryGh()

const dispute = {
  questionId: question.id,
  revision: question.revision,
  openedBy: by,
  issue,
  grounds,
  status: 'open',
  openedAt: new Date().toISOString(),
}

if (fs.existsSync(file)) {
  console.error(`${file} already exists.`)
  process.exit(1)
}

writeJson(file, dispute)
console.log(`Recorded ${file}`)
if (issue) {
  console.log(`Dispute issue: ${issue}`)
} else {
  console.log('No issue number recorded. Open one with the template, then add "issue": <number> to the dispute file.')
}

console.log('Promotion of this question is now blocked until the dispute is resolved.')

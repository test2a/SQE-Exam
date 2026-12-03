#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {
  PATHS,
  buildTaxonomyIndex,
  loadQuestions,
  loadTaxonomy,
  parseArgs,
  todayIso,
  writeJson,
} from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const taxonomy = loadTaxonomy()
const index = buildTaxonomyIndex(taxonomy)

const flkId = String(args.flk ?? '').toUpperCase()
const flk = taxonomy.flks.find((entry) => entry.id === flkId)
if (!flk) {
  console.error('Usage: npm run q:new -- --flk FLK1 --subject contract --topic formation-offer-and-acceptance')
  console.error(`FLK must be one of: ${taxonomy.flks.map((entry) => entry.id).join(', ')}`)
  process.exit(1)
}

const subject = flk.subjects.find((entry) => entry.id === args.subject)
if (!subject) {
  console.error(`Subject "${args.subject}" not found in ${flk.id}.`)
  console.error(subjectList(flk))
  process.exit(1)
}

const topic = subject.topics.find((entry) => entry.id === args.topic)
if (!topic) {
  console.error(`Topic "${args.topic}" not found in ${flk.id}/${subject.id}.`)
  console.error(subject.topics.map((entry) => `  · ${entry.id}`).join('\n'))
  process.exit(1)
}

const all = loadQuestions()
const prefix = `${flk.id.toLowerCase()}-${subject.id}-`
let nextNumber = 1
for (const entry of all) {
  const match = entry.question.id?.match(new RegExp(`^${prefix}(\\d{4})$`))
  if (match) nextNumber = Math.max(nextNumber, Number(match[1]) + 1)
}

const id = args.id ? String(args.id) : `${prefix}${String(nextNumber).padStart(4, '0')}`
const file = path.join(PATHS.pending, `${id}.json`)
if (fs.existsSync(file)) {
  console.error(`${file} already exists.`)
  process.exit(1)
}

const template = {
  schemaVersion: 1,
  id,
  revision: 1,
  flk: flk.id,
  subject: subject.id,
  topics: [topic.id],
  stem: 'TODO: a realistic client scenario of 60–220 words ending in a single question mark. Ask for the single best answer.',
  options: [
    { key: 'A', text: 'TODO: plausible but wrong' },
    { key: 'B', text: 'TODO: plausible but wrong' },
    { key: 'C', text: 'TODO: the best answer' },
    { key: 'D', text: 'TODO: plausible but wrong' },
    { key: 'E', text: 'TODO: plausible but wrong' },
  ],
  answer: 'C',
  reasoning:
    'TODO: at least 180 characters. State the rule, apply it to the facts, and reach the answer. Cite the authority in the text as well as in the authorities array.',
  whyWrong: {
    A: 'TODO: why A is wrong',
    B: 'TODO: why B is wrong',
    D: 'TODO: why D is wrong',
    E: 'TODO: why E is wrong',
  },
  authorities: [
    {
      type: 'statute',
      cite: 'TODO: statute and section',
      url: 'https://www.legislation.gov.uk/',
    },
  ],
  lawAsOf: todayIso(),
  specRef: 'TODO: SQE1 specification reference',
  difficulty: 'standard',
  status: 'pending',
  createdBy: 'agent:your-model',
  createdAt: new Date().toISOString(),
}

writeJson(file, template)
console.log(`Created ${file}`)
console.log('Fill every TODO, then: npm run q:validate')
console.log(`Request reviews with: npm run q:next -- --reviewer agent:your-model`)

function subjectList(flkEntry) {
  return flkEntry.subjects.map((entry) => `  · ${entry.id}`).join('\n')
}

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const PATHS = {
  taxonomy: path.join(ROOT, 'data', 'taxonomy.json'),
  pending: path.join(ROOT, 'questions', 'pending'),
  verified: path.join(ROOT, 'questions', 'verified'),
  rejected: path.join(ROOT, 'questions', 'rejected'),
  reviews: path.join(ROOT, 'questions', 'reviews'),
  disputes: path.join(ROOT, 'questions', 'disputes'),
  generated: path.join(ROOT, 'src', 'generated'),
}

export const SCHEMA_VERSION = 1
export const GATES = [
  'answerCorrect',
  'distractorsWrong',
  'reasoningSound',
  'lawCurrent',
  'specInScope',
  'singleBestAnswer',
]
export const VERDICTS = ['approve', 'changes-requested', 'reject']
export const AUTHORITY_TYPES = ['statute', 'case', 'regulation', 'guidance']

/**
 * Five options (A–E) is the standard, matching the SQE1 format. Questions verified before that
 * became mandatory carry `optionsStandard: 4` and are grandfathered at four. Anything new has to
 * reach five before it can be promoted.
 */
export const OPTIONS_STANDARD = 5
export const LEGACY_OPTIONS = 4

export function optionsFloor(q) {
  return q?.optionsStandard === LEGACY_OPTIONS ? LEGACY_OPTIONS : OPTIONS_STANDARD
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

export function ensureDirs() {
  for (const dir of [
    PATHS.pending,
    PATHS.verified,
    PATHS.rejected,
    PATHS.reviews,
    PATHS.disputes,
    PATHS.generated,
  ]) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

export function listJson(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => path.join(dir, file))
}

export function loadQuestions() {
  const pending = listJson(PATHS.pending).map((file) => ({ file, question: readJson(file), location: 'pending' }))
  const verified = listJson(PATHS.verified).map((file) => ({ file, question: readJson(file), location: 'verified' }))
  const rejected = listJson(PATHS.rejected).map((file) => ({ file, question: readJson(file), location: 'rejected' }))
  return [...pending, ...verified, ...rejected]
}

export function loadReviews() {
  const reviews = []
  if (!fs.existsSync(PATHS.reviews)) return reviews
  for (const dir of fs.readdirSync(PATHS.reviews)) {
    const full = path.join(PATHS.reviews, dir)
    if (!fs.statSync(full).isDirectory()) continue
    for (const file of listJson(full)) {
      reviews.push({ file, review: readJson(file) })
    }
  }
  return reviews.sort((a, b) => String(a.review.checkedAt).localeCompare(String(b.review.checkedAt)))
}

export function loadDisputes() {
  return listJson(PATHS.disputes).map((file) => ({ file, dispute: readJson(file) }))
}

export function loadTaxonomy() {
  return readJson(PATHS.taxonomy)
}

export function buildTaxonomyIndex(taxonomy) {
  const subjects = new Map()
  const topics = new Map()
  for (const flk of taxonomy.flks) {
    for (const subject of flk.subjects) {
      subjects.set(`${flk.id}/${subject.id}`, { flk, subject })
      for (const topic of subject.topics) {
        topics.set(`${flk.id}/${subject.id}/${topic.id}`, { flk, subject, topic })
      }
    }
  }
  return { subjects, topics }
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const WORD = /[a-z0-9]+/g

function tokens(text) {
  return (String(text).toLowerCase().match(WORD) ?? []).join(' ')
}

function shingles(text, size = 4) {
  const words = tokens(text).split(' ').filter(Boolean)
  const set = new Set()
  for (let i = 0; i + size <= words.length; i += 1) set.add(words.slice(i, i + size).join(' '))
  if (set.size === 0 && words.length > 0) set.add(words.join(' '))
  return set
}

export function stemSimilarity(a, b) {
  if (tokens(a) === tokens(b)) return 1
  const left = shingles(a)
  const right = shingles(b)
  if (left.size === 0 || right.size === 0) return 0
  let intersection = 0
  for (const item of left) if (right.has(item)) intersection += 1
  return intersection / (left.size + right.size - intersection)
}

function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
}

function isIsoDateTime(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

export function validateQuestion(q, context) {
  const errors = []
  const warnings = []
  const add = (message) => errors.push(message)
  const warn = (message) => warnings.push(message)
  const { subjectIndex, topicIndex, allQuestions = [], location = 'pending', now = new Date() } = context ?? {}

  if (!q || typeof q !== 'object' || Array.isArray(q)) {
    return { errors: ['question is not a JSON object'], warnings }
  }

  if (q.schemaVersion !== SCHEMA_VERSION) add(`schemaVersion must be ${SCHEMA_VERSION}`)
  if (typeof q.id !== 'string' || !/^flk[12]-[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}$/.test(q.id)) {
    add('id must look like flk1-contract-0001')
  }
  if (!Number.isInteger(q.revision) || q.revision < 1) add('revision must be a positive integer')

  if (q.flk !== 'FLK1' && q.flk !== 'FLK2') add('flk must be FLK1 or FLK2')
  if (typeof q.id === 'string' && typeof q.flk === 'string' && !q.id.startsWith(q.flk.toLowerCase() + '-')) {
    add(`id prefix must match flk (expected ${q.flk.toLowerCase()}-...)`)
  }

  if (!subjectIndex || !subjectIndex.has(`${q.flk}/${q.subject}`)) {
    add(`subject "${q.subject}" is not in the ${q.flk} taxonomy`)
  }

  if (!Array.isArray(q.topics) || q.topics.length === 0) {
    add('topics must be a non-empty array')
  } else {
    for (const topic of q.topics) {
      if (!topicIndex || !topicIndex.has(`${q.flk}/${q.subject}/${topic}`)) {
        add(`topic "${topic}" is not in ${q.flk}/${q.subject}`)
      }
    }
  }

  if (typeof q.stem !== 'string' || q.stem.trim().length < 60) add('stem must be at least 60 characters')
  if (typeof q.stem === 'string' && q.stem.length > 1600) warn('stem is longer than 1600 characters')
  if (typeof q.stem === 'string' && !q.stem.trim().endsWith('?')) {
    warn('stem does not end with a question mark')
  }
  if (typeof q.stem === 'string' && /\b(except|not true|incorrect)\b/i.test(q.stem)) {
    warn('negative stem detected — SQE questions usually ask for the best answer directly')
  }
  if (typeof q.stem === 'string' && /<[a-z][\s\S]*>/i.test(q.stem)) add('stem must be plain text, not HTML')

  const floor = optionsFloor(q)
  if (!Array.isArray(q.options) || q.options.length < floor || q.options.length > OPTIONS_STANDARD) {
    add(
      floor === OPTIONS_STANDARD
        ? 'options must be an array of exactly five answers (A–E), as the real SQE1 uses five'
        : 'a grandfathered four-option question may not have more than four options; raise it to five instead',
    )
  } else {
    const keys = new Set()
    const texts = new Set()
    for (const option of q.options) {
      if (typeof option?.key !== 'string' || !/^[A-E]$/.test(option.key)) add('every option needs a key A–E')
      if (keys.has(option.key)) add(`duplicate option key ${option.key}`)
      keys.add(option.key)
      if (typeof option?.text !== 'string' || option.text.trim().length < 2) {
        add(`option ${option?.key} has no text`)
      } else {
        const normalized = tokens(option.text)
        if (texts.has(normalized)) add(`option ${option.key} duplicates another option`)
        texts.add(normalized)
        if (/\b(all|none)\s+of\s+the\s+above\b/i.test(option.text)) {
          add('options must not use "all/none of the above"')
        }
      }
    }
    if (!keys.has(q.answer)) add(`answer "${q.answer}" does not match an option key`)

    // A correct option that is much longer than every distractor is a test-taking cue: candidates
    // learn to pick the longest sentence. Not an error, because some correct answers genuinely need
    // more words than a wrong one, but worth seeing before review.
    const answerOption = q.options.find((option) => option.key === q.answer)
    if (answerOption && typeof answerOption.text === 'string') {
      const wrongLengths = q.options
        .filter((option) => option.key !== q.answer && typeof option.text === 'string')
        .map((option) => option.text.trim().length)
      const longestWrong = Math.max(0, ...wrongLengths)
      const correctLength = answerOption.text.trim().length
      if (longestWrong > 0 && correctLength > longestWrong * 1.2) {
        warn(
          `the correct option is ${Math.round((correctLength / longestWrong - 1) * 100)}% longer than the longest wrong option — a length cue gives the answer away`,
        )
      }
    }
  }

  if (typeof q.reasoning !== 'string' || q.reasoning.trim().length < 180) {
    add('reasoning must be at least 180 characters')
  }
  if (typeof q.reasoning === 'string' && /<[a-z][\s\S]*>/i.test(q.reasoning)) {
    add('reasoning must be plain text, not HTML')
  }

  if (q.whyWrong !== undefined) {
    if (typeof q.whyWrong !== 'object' || q.whyWrong === null || Array.isArray(q.whyWrong)) {
      add('whyWrong must be an object keyed by option letter')
    } else {
      if (q.whyWrong[q.answer]) add('whyWrong must not explain the correct answer as wrong')
      for (const option of q.options ?? []) {
        if (option.key === q.answer) continue
        const text = q.whyWrong[option.key]
        if (typeof text !== 'string' || text.trim().length < 20) {
          warn(`whyWrong.${option.key} is missing or too short`)
        }
      }
      for (const key of Object.keys(q.whyWrong)) {
        if (!(q.options ?? []).some((option) => option.key === key)) {
          add(`whyWrong has an entry for unknown option ${key}`)
        }
      }
    }
  } else {
    warn('whyWrong is missing (recommended: explain why each distractor fails)')
  }

  if (!Array.isArray(q.authorities) || q.authorities.length === 0) {
    add('authorities must be a non-empty array')
  } else {
    for (const authority of q.authorities) {
      if (!AUTHORITY_TYPES.includes(authority?.type)) {
        add(`authority type must be one of ${AUTHORITY_TYPES.join(', ')}`)
      }
      if (typeof authority?.cite !== 'string' || authority.cite.trim().length < 3) {
        add('every authority needs a citation')
      }
      if (authority?.url !== undefined && !String(authority.url).startsWith('https://')) {
        add(`authority URL must be https: ${authority.url}`)
      }
    }
  }

  if (!isIsoDate(q.lawAsOf)) {
    add('lawAsOf must be a YYYY-MM-DD date')
  } else {
    const asOf = Date.parse(q.lawAsOf)
    if (asOf > now.getTime() + 24 * 60 * 60 * 1000) add('lawAsOf cannot be in the future')
    const ageDays = (now.getTime() - asOf) / (24 * 60 * 60 * 1000)
    if (ageDays > 365) warn(`lawAsOf is ${Math.round(ageDays)} days old — re-check the law`)
    else if (ageDays > 180) warn('lawAsOf is more than six months old — re-check the law')
  }

  if (q.difficulty !== undefined && !['foundation', 'standard', 'advanced'].includes(q.difficulty)) {
    add('difficulty must be foundation, standard or advanced')
  }
  if (q.status !== undefined && q.status !== location && !(location === 'pending' && q.status === 'pending')) {
    // verified files carry status "verified"; pending files must not claim to be verified
    if (location === 'pending' && q.status !== 'pending') add('a pending question must have status "pending"')
    if (location === 'verified' && q.status !== 'verified') add('a verified question must have status "verified"')
  }
  if (q.createdBy !== undefined && typeof q.createdBy !== 'string') add('createdBy must be a string')
  if (q.createdAt !== undefined && !isIsoDateTime(q.createdAt)) add('createdAt must be an ISO timestamp')

  if (q.id) {
    for (const other of allQuestions) {
      if (other.question?.id === q.id && other.location !== location) {
        add(`id ${q.id} already exists in ${other.location}`)
      }
      if (other.question?.id === q.id || other.location === location) continue
      const similarity = stemSimilarity(q.stem ?? '', other.question?.stem ?? '')
      if (similarity >= 0.85) add(`stem is ${Math.round(similarity * 100)}% similar to ${other.question.id}`)
      else if (similarity >= 0.65) warn(`stem is ${Math.round(similarity * 100)}% similar to ${other.question.id}`)
    }
  }

  return { errors, warnings }
}

export function gatePasses(review) {
  return GATES.every((gate) => review?.gates?.[gate] === 'pass')
}

/**
 * Which model family wrote this? "agent:bharatcode/deepseek-v4.1-flash:author-1" and the review's
 * `model` field both reduce to "deepseek-v4.1-flash". A reviewer from the author's own family is
 * not independent, even when the identity strings differ.
 */
export function familyOf(identity) {
  const text = String(identity ?? '').trim()
  if (!text) return null
  const last = text.includes('/') ? text.slice(text.lastIndexOf('/') + 1) : text
  const family = last.split(':')[0].trim().toLowerCase()
  return family || null
}

/**
 * The maker behind a model, which is what independence actually turns on.
 *
 * One lab's models share training data, house style and blind spots, so Nemotron Ultra grading
 * work that Nemotron Lightning already approved is one check, not two. `familyOf` returns the
 * model id (which keeps identity distinct on disk); this maps it to the lab that made it.
 */
const VENDORS = [
  [/nemotron|nvidia/i, 'nvidia'],
  [/glm|chatglm/i, 'zhipu-glm'],
  [/deepseek/i, 'deepseek'],
  [/gemma|gemini|google/i, 'google'],
  [/qwen|alibaba/i, 'qwen'],
  [/flint|recursive/i, 'recursive'],
  [/muse|ember|llama|meta\//i, 'meta'],
  [/mixtral|mistral|codestral/i, 'mistral'],
  [/claude|anthropic/i, 'anthropic'],
  [/gpt|openai|o[134]-/i, 'openai'],
  [/tinsel|seaglass|tidepool|big-pickle|pickle|mimo|subq|solar|upstage|stepfun/i, 'opencode-free'],
]

export function vendorOf(identity) {
  const family = familyOf(identity)
  if (!family) return null
  for (const [pattern, vendor] of VENDORS) if (pattern.test(family)) return vendor
  return family
}

/** An approval counts toward the two-review gate only if it comes from another model family. */
export function approvalIsIndependent(question, review) {
  const author = vendorOf(question?.createdBy)
  const reviewer = vendorOf(review?.model ?? review?.reviewer)
  if (!author || !reviewer) return false
  return author !== reviewer
}

/**
 * Strict rule (AGENTS.md non-negotiable 5): the two approvals must come from two different labs,
 * and neither may be the author's. One lab grading the same question twice — Ultra and Lightning
 * are both NVIDIA — is one check, not two.
 */
export function approvalsSpanFamilies(approvals) {
  const vendors = new Set(
    approvals.map((review) => vendorOf(review?.model ?? review?.reviewer)).filter(Boolean),
  )
  return vendors.size >= 2
}

export function validateReview(review, context) {
  const errors = []
  const warnings = []
  const add = (message) => errors.push(message)
  const warn = (message) => warnings.push(message)
  const { questionById } = context ?? {}

  if (!review || typeof review !== 'object') return { errors: ['review is not an object'], warnings }

  if (typeof review.questionId !== 'string') add('questionId is required')
  const question = questionById?.get(review.questionId)
  if (questionById && !question) add(`unknown questionId ${review.questionId}`)
  if (question && review.revision !== question.revision) {
    warn(`review targets revision ${review.revision}, question is revision ${question.revision} (not counted)`)
  }
  if (!Number.isInteger(review.revision) || review.revision < 1) add('revision must be a positive integer')
  if (typeof review.reviewer !== 'string' || review.reviewer.trim().length < 3) {
    add('reviewer is required (for example agent:model-name)')
  }
  if (question?.createdBy && review.reviewer?.toLowerCase() === String(question.createdBy).toLowerCase()) {
    add('an author cannot review their own question')
  }
  if (question && review.verdict === 'approve' && !approvalIsIndependent(question, review)) {
    warn(
      `approval comes from the author's own model family (${familyOf(question.createdBy)}); it does not count toward the two independent approvals`,
    )
  }
  if (!VERDICTS.includes(review.verdict)) add(`verdict must be one of ${VERDICTS.join(', ')}`)
  if (typeof review.checkedAt !== 'string' || Number.isNaN(Date.parse(review.checkedAt))) {
    add('checkedAt must be an ISO timestamp')
  }
  if (!review.gates || typeof review.gates !== 'object') {
    add('gates object is required')
  } else {
    for (const gate of GATES) {
      if (!['pass', 'fail'].includes(review.gates[gate])) add(`gate ${gate} must be pass or fail`)
    }
    for (const key of Object.keys(review.gates)) {
      if (!GATES.includes(key)) warn(`unknown gate ${key}`)
    }
  }

  if (review.verdict === 'approve') {
    if (!gatePasses(review)) add('an approval must pass every gate')
    if (typeof review.notes !== 'string' || review.notes.trim().length < 40) {
      add('an approval needs at least 40 characters of notes on what was checked')
    }
  } else if (typeof review.notes !== 'string' || review.notes.trim().length < 20) {
    add('a non-approval needs notes explaining the objection')
  }

  if (review.citations !== undefined && !Array.isArray(review.citations)) {
    add('citations must be an array of strings or URLs')
  }

  return { errors, warnings }
}

/** Latest review per reviewer for the question's current revision. */
export function latestReviewsFor(question, reviews) {
  const applicable = reviews.filter(
    (entry) => entry.review.questionId === question.id && entry.review.revision === question.revision,
  )
  const byReviewer = new Map()
  for (const entry of applicable) {
    const key = String(entry.review.reviewer).toLowerCase()
    const previous = byReviewer.get(key)
    if (!previous || Date.parse(entry.review.checkedAt) >= Date.parse(previous.review.checkedAt)) {
      byReviewer.set(key, entry)
    }
  }
  return [...byReviewer.values()].map((entry) => entry.review)
}

export function assessQuestion(question, allReviews, allDisputes) {
  const reviews = latestReviewsFor(question, allReviews)
  const approving = reviews.filter((review) => review.verdict === 'approve' && gatePasses(review))
  const approvals = approving.filter((review) => approvalIsIndependent(question, review))
  const selfFamily = approving.filter((review) => !approvalIsIndependent(question, review))
  const blocking = reviews.filter((review) => review.verdict !== 'approve' || !gatePasses(review))
  const disputes = allDisputes.filter((entry) => entry.dispute.questionId === question.id)
  const openDisputes = disputes.filter((entry) => entry.dispute.status === 'open')
  const amendPending = disputes.filter(
    (entry) =>
      entry.dispute.status === 'resolved' &&
      entry.dispute.resolution?.action === 'amend' &&
      question.revision <= Number(entry.dispute.revision),
  )

  const eligible =
    approvals.length >= 2 &&
    approvalsSpanFamilies(approvals) &&
    blocking.length === 0 &&
    openDisputes.length === 0 &&
    amendPending.length === 0

  return { reviews, approvals, selfFamily, blocking, disputes, openDisputes, amendPending, eligible }
}

export function bankFingerprint(questions) {
  const hash = crypto.createHash('sha256')
  for (const q of questions) hash.update(`${q.id}:${q.revision};`)
  return hash.digest('hex').slice(0, 12)
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function nowIso() {
  return new Date().toISOString()
}

export function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (!token.startsWith('--')) continue
    const key = token.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) {
      args[key] = true
    } else {
      args[key] = next
      i += 1
    }
  }
  return args
}

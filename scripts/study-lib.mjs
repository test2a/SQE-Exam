import fs from 'node:fs'
import path from 'node:path'
import { ROOT, loadTaxonomy, buildTaxonomyIndex } from './lib.mjs'

const STUDY_DIR = path.join(ROOT, 'data/study-tools')
const TOOL_TYPES = ['flashcards', 'chart', 'flowchart', 'guide']
const DIFFICULTIES = ['foundation', 'standard', 'advanced']
const AUTHORITY_TYPES = ['statute', 'case', 'regulation', 'guidance']

function isPlainText(value) {
  if (typeof value !== 'string') return false
  const text = value.trim()
  if (!text) return false
  if (/<[a-z][^>]*>/i.test(text)) return false
  if (/\*\*|__|\[[^\]]+\]\([^)]+\)/.test(text)) return false
  if (/[“”‘’]/.test(text)) return false
  if (/[\u2013\u2014]/.test(text)) return false
  if (/^\s{0,3}#{1,6}\s/m.test(text)) return false
  if (/\b(TODO|TBD|lorem ipsum|placeholder)\b/i.test(text)) return false
  return true
}

function checkText(errors, label, value) {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(`${label} is required`)
    return
  }
  if (!isPlainText(value)) {
    errors.push(`${label} must be plain text (no HTML, markdown, curly quotes or placeholders)`)
  }
}

function validateAuthorities(errors, label, authorities) {
  if (!Array.isArray(authorities) || authorities.length === 0) {
    errors.push(`${label}: at least one authority is required`)
    return
  }
  for (const [i, a] of authorities.entries()) {
    if (!a || typeof a !== 'object') {
      errors.push(`${label}: authority ${i + 1} must be an object`)
      continue
    }
    if (!AUTHORITY_TYPES.includes(a.type)) {
      errors.push(`${label}: authority ${i + 1} type must be one of ${AUTHORITY_TYPES.join(', ')}`)
    }
    if (typeof a.cite !== 'string' || a.cite.trim().length < 3) {
      errors.push(`${label}: authority ${i + 1} needs a citation`)
    } else if (!isPlainText(a.cite)) {
      errors.push(`${label}: authority ${i + 1} citation must be plain text`)
    }
    if (a.url !== undefined && !String(a.url).startsWith('https://')) {
      errors.push(`${label}: authority ${i + 1} URL must be https`)
    }
  }
}

export function validateStudyTool(tool, context = {}) {
  const errors = []
  const { subjectIndex, topicIndex } = context
  const label = tool?.id ? `tool ${tool.id}` : 'tool'

  if (!tool || typeof tool !== 'object') return { errors: ['tool is not an object'] }
  if (typeof tool.id !== 'string' || !/^[a-z0-9][a-z0-9-]{4,}$/.test(tool.id)) {
    errors.push(`${label}: id must be a lowercase slug (letters, digits, hyphens)`)
  }
  if (typeof tool.title !== 'string' || tool.title.trim().length < 5 || tool.title.trim().length > 140) {
    errors.push(`${label}: title must be 5-140 characters`)
  } else if (!isPlainText(tool.title)) {
    errors.push(`${label}: title must be plain text`)
  }
  if (typeof tool.summary !== 'string' || tool.summary.trim().length < 20 || tool.summary.trim().length > 420) {
    errors.push(`${label}: summary must be 20-420 characters`)
  } else if (!isPlainText(tool.summary)) {
    errors.push(`${label}: summary must be plain text`)
  }
  if (!DIFFICULTIES.includes(tool.difficulty)) {
    errors.push(`${label}: difficulty must be one of ${DIFFICULTIES.join(', ')}`)
  }
  if (typeof tool.lawAsOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tool.lawAsOf)) {
    errors.push(`${label}: lawAsOf must be YYYY-MM-DD`)
  } else if (Number.isNaN(Date.parse(tool.lawAsOf))) {
    errors.push(`${label}: lawAsOf is not a valid date`)
  }
  if (!TOOL_TYPES.includes(tool.type)) {
    errors.push(`${label}: type must be one of ${TOOL_TYPES.join(', ')}`)
  }
  if (typeof tool.topic !== 'string' || !tool.topic) {
    errors.push(`${label}: topic is required`)
  } else if (context.topicIds && !context.topicIds.has(tool.topic)) {
    errors.push(`${label}: unknown topic ${tool.topic}`)
  }
  validateAuthorities(errors, label, tool.authorities)

  const content = tool.content
  if (!content || typeof content !== 'object') {
    errors.push(`${label}: content is required`)
  } else if (tool.type === 'flashcards') {
    if (!Array.isArray(content.cards) || content.cards.length < 2) {
      errors.push(`${label}: flashcards content.cards must have at least 2 cards`)
    } else {
      for (const [i, card] of content.cards.entries()) {
        checkText(errors, `${label}: card ${i + 1} front`, card?.front)
        checkText(errors, `${label}: card ${i + 1} back`, card?.back)
      }
    }
  } else if (tool.type === 'chart') {
    if (!Array.isArray(content.columns) || content.columns.length < 2) {
      errors.push(`${label}: chart content.columns must have at least 2 columns`)
    } else {
      for (const [i, col] of content.columns.entries()) checkText(errors, `${label}: column ${i + 1}`, col)
    }
    if (!Array.isArray(content.rows) || content.rows.length < 2) {
      errors.push(`${label}: chart content.rows must have at least 2 rows`)
    } else {
      for (const [i, row] of content.rows.entries()) {
        if (!Array.isArray(row)) {
          errors.push(`${label}: chart row ${i + 1} must be an array`)
          continue
        }
        if (Array.isArray(content.columns) && row.length !== content.columns.length) {
          errors.push(`${label}: chart row ${i + 1} must have ${content.columns.length} cells`)
        }
        for (const [j, cell] of row.entries()) checkText(errors, `${label}: row ${i + 1} cell ${j + 1}`, cell)
      }
    }
    if (content.note !== undefined) checkText(errors, `${label}: chart note`, content.note)
  } else if (tool.type === 'flowchart') {
    if (!Array.isArray(content.steps) || content.steps.length < 3) {
      errors.push(`${label}: flowchart content.steps must have at least 3 steps`)
    } else {
      for (const [i, step] of content.steps.entries()) {
        checkText(errors, `${label}: step ${i + 1} title`, step?.title)
        checkText(errors, `${label}: step ${i + 1} detail`, step?.detail)
        if (step?.branches !== undefined) {
          if (!Array.isArray(step.branches) || step.branches.length === 0) {
            errors.push(`${label}: step ${i + 1} branches must be a non-empty array when present`)
          } else {
            for (const [j, b] of step.branches.entries()) checkText(errors, `${label}: step ${i + 1} branch ${j + 1}`, b)
          }
        }
      }
    }
  } else if (tool.type === 'guide') {
    if (!Array.isArray(content.sections) || content.sections.length < 2) {
      errors.push(`${label}: guide content.sections must have at least 2 sections`)
    } else {
      for (const [i, section] of content.sections.entries()) {
        checkText(errors, `${label}: section ${i + 1} heading`, section?.heading)
        checkText(errors, `${label}: section ${i + 1} body`, section?.body)
      }
    }
  }
  return { errors }
}

export function loadStudyParts() {
  if (!fs.existsSync(STUDY_DIR)) return []
  const files = fs.readdirSync(STUDY_DIR).filter((f) => f.endsWith('.json')).sort()
  return files.map((file) => ({
    file,
    data: JSON.parse(fs.readFileSync(path.join(STUDY_DIR, file), 'utf8')),
  }))
}

export function validateAllStudyTools() {
  const taxonomy = loadTaxonomy()
  const index = buildTaxonomyIndex(taxonomy)
  const errors = []
  const warnings = []
  const tools = []
  const seenIds = new Set()
  const seenTopicType = new Map()
  const parts = loadStudyParts()

  for (const { file, data } of parts) {
    if (!data || typeof data !== 'object') {
      errors.push(`${file}: part must be a JSON object`)
      continue
    }
    const flk = taxonomy.flks.find((f) => f.id === data.flk)
    if (!flk) {
      errors.push(`${file}: unknown or missing flk ${data.flk}`)
      continue
    }
    const subject = flk.subjects.find((s) => s.id === data.subject)
    if (!subject) {
      errors.push(`${file}: unknown or missing subject ${data.subject} in ${flk.id}`)
      continue
    }
    if (!Array.isArray(data.tools)) {
      errors.push(`${file}: tools must be an array`)
      continue
    }
    const topicIds = new Set(subject.topics.map((t) => t.id))
    for (const raw of data.tools) {
      const tool = { ...raw, flk: flk.id, subject: subject.id }
      if (tool.topic && !tool.subject) tool.subject = subject.id
      const { errors: toolErrors } = validateStudyTool(tool, { subjectIndex: index.subjects, topicIndex: index.topics, topicIds })
      for (const e of toolErrors) errors.push(`${file}: ${e}`)
      if (seenIds.has(tool.id)) errors.push(`${file}: duplicate tool id ${tool.id}`)
      seenIds.add(tool.id)
      const key = `${flk.id}/${subject.id}/${tool.topic}/${tool.type}`
      seenTopicType.set(key, (seenTopicType.get(key) ?? 0) + 1)
      tools.push(tool)
    }
  }

  // Coverage check across the whole taxonomy.
  let totalTopics = 0
  let coveredAny = 0
  let coveredAllTypes = 0
  for (const flk of taxonomy.flks) {
    for (const subject of flk.subjects) {
      for (const topic of subject.topics) {
        totalTopics += 1
        const present = TOOL_TYPES.filter((type) => (seenTopicType.get(`${flk.id}/${subject.id}/${topic.id}/${type}`) ?? 0) > 0)
        if (present.length > 0) coveredAny += 1
        if (present.length === TOOL_TYPES.length) coveredAllTypes += 1
        else {
          const missing = TOOL_TYPES.filter((type) => !present.includes(type))
          warnings.push(`${flk.id}/${subject.id}/${topic.id}: missing tool type(s): ${missing.join(', ')}`)
        }
      }
    }
  }

  return { taxonomy, errors, warnings, tools, totalTopics, coveredAny, coveredAllTypes, parts: parts.length }
}

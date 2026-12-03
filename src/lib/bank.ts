import type {
  Flk,
  FlkId,
  Question,
  QuestionStat,
  Scope,
  Subject,
  Taxonomy,
} from './types'

export const ALL_SCOPE: Scope = { kind: 'all' }

export function allSubjects(taxonomy: Taxonomy): { flk: Flk; subject: Subject }[] {
  return taxonomy.flks.flatMap((flk) => flk.subjects.map((subject) => ({ flk, subject })))
}

export function findFlk(taxonomy: Taxonomy, id: FlkId): Flk | undefined {
  return taxonomy.flks.find((f) => f.id === id)
}

export function findSubject(
  taxonomy: Taxonomy,
  flkId: FlkId,
  subjectId: string,
): { flk: Flk; subject: Subject } | undefined {
  const flk = findFlk(taxonomy, flkId)
  const subject = flk?.subjects.find((s) => s.id === subjectId)
  return flk && subject ? { flk, subject } : undefined
}

export function topicName(taxonomy: Taxonomy, flkId: FlkId, subjectId: string, topicId: string): string {
  return (
    findSubject(taxonomy, flkId, subjectId)?.subject.topics.find((t) => t.id === topicId)?.name ?? topicId
  )
}

export function subjectName(taxonomy: Taxonomy, flkId: FlkId, subjectId: string): string {
  return findSubject(taxonomy, flkId, subjectId)?.subject.name ?? subjectId
}

export function matchesScope(q: Question, scope: Scope): boolean {
  switch (scope.kind) {
    case 'all':
      return true
    case 'flk':
      return q.flk === scope.flk
    case 'subject':
      return q.flk === scope.flk && q.subject === scope.subject
    case 'topic':
      return q.flk === scope.flk && q.subject === scope.subject && q.topics.includes(scope.topic)
    default:
      return false
  }
}

export function filterQuestions(questions: Question[], scope: Scope): Question[] {
  return questions.filter((q) => matchesScope(q, scope))
}

export function scopeLabel(taxonomy: Taxonomy, scope: Scope): string {
  switch (scope.kind) {
    case 'all':
      return 'All subjects'
    case 'flk':
      return `${scope.flk} · all subjects`
    case 'subject':
      return `${scope.flk} · ${subjectName(taxonomy, scope.flk, scope.subject)}`
    case 'topic':
      return `${scope.flk} · ${subjectName(taxonomy, scope.flk, scope.subject)} · ${topicName(
        taxonomy,
        scope.flk,
        scope.subject,
        scope.topic,
      )}`
    default:
      return 'Practice'
  }
}

export function countsBySubject(questions: Question[]): Record<string, number> {
  return questions.reduce<Record<string, number>>((acc, q) => {
    const key = `${q.flk}/${q.subject}`
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})
}

export function shuffle<T>(items: T[]): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Smart mix: unseen questions first, then previously missed, then the rest.
 * Within each tier the order is shuffled so repeat sessions differ.
 */
export function pickQuestions(
  pool: Question[],
  count: number,
  stats: Record<string, QuestionStat>,
  smartMix: boolean,
): Question[] {
  if (!smartMix) return shuffle(pool).slice(0, count)

  const unseen: Question[] = []
  const missed: Question[] = []
  const known: Question[] = []

  for (const q of pool) {
    const stat = stats[q.id]
    if (!stat || stat.seen === 0) unseen.push(q)
    else if (stat.correct < stat.seen) missed.push(q)
    else known.push(q)
  }

  const ordered = [...shuffle(unseen), ...shuffle(missed), ...shuffle(known)]
  return ordered.slice(0, count)
}

export function accuracy(stat: QuestionStat | undefined): number | null {
  if (!stat || stat.seen === 0) return null
  return stat.correct / stat.seen
}

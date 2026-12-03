import type { Attempt, QuestionStat, Settings } from './types'

const PREFIX = 'sqe.v1'

export const DEFAULT_SETTINGS: Settings = {
  secondsPerQuestion: 84,
  smartMix: true,
  theme: 'system',
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${PREFIX}.${key}`)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(`${PREFIX}.${key}`, JSON.stringify(value))
  } catch {
    // Storage full or blocked (private mode) — practice still works in memory.
  }
}

export function loadSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>('settings', {}) }
}

export function saveSettings(settings: Settings): void {
  write('settings', settings)
}

export function loadAttempts(): Attempt[] {
  const attempts = read<Attempt[]>('attempts', [])
  return Array.isArray(attempts) ? attempts : []
}

export function getAttempt(id: string): Attempt | undefined {
  return loadAttempts().find((a) => a.id === id)
}

export function saveAttempt(attempt: Attempt): void {
  const attempts = loadAttempts()
  attempts.unshift(attempt)
  write('attempts', attempts.slice(0, 60))
}

export function clearAttempts(): void {
  write('attempts', [])
  write('questionStats', {})
}

export function loadQuestionStats(): Record<string, QuestionStat> {
  return read<Record<string, QuestionStat>>('questionStats', {})
}

export function recordQuestionStats(attempt: Attempt): void {
  const stats = loadQuestionStats()
  for (const answer of attempt.answers) {
    const prev = stats[answer.questionId] ?? { seen: 0, correct: 0, lastAt: 0 }
    stats[answer.questionId] = {
      seen: prev.seen + 1,
      correct: prev.correct + (answer.correct ? 1 : 0),
      lastAt: attempt.finishedAt,
    }
  }
  write('questionStats', stats)
}

export interface LibraryStats {
  attempts: number
  questionsSeen: number
  answered: number
  correct: number
  streakDays: number
}

export function libraryStats(attempts: Attempt[], stats: Record<string, QuestionStat>): LibraryStats {
  const answered = attempts.reduce((sum, a) => sum + a.answers.length, 0)
  const correct = attempts.reduce((sum, a) => sum + a.correct, 0)
  const questionsSeen = Object.keys(stats).length

  const days = new Set(
    attempts.map((a) => {
      const d = new Date(a.finishedAt)
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    }),
  )
  let streak = 0
  const cursor = new Date()
  for (;;) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`
    if (!days.has(key)) {
      if (streak === 0) {
        cursor.setDate(cursor.getDate() - 1)
        const yesterday = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`
        if (!days.has(yesterday)) break
      } else break
    } else {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
  }

  return { attempts: attempts.length, questionsSeen, answered, correct, streakDays: streak }
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatDate(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ts))
}

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts))
}

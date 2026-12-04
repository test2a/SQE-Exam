export type FlkId = 'FLK1' | 'FLK2'

export interface Topic {
  id: string
  name: string
}

export interface Subject {
  id: string
  name: string
  short: string
  topics: Topic[]
}

export interface Flk {
  id: FlkId
  name: string
  blurb: string
  subjects: Subject[]
}

export interface Taxonomy {
  version: string
  specVersion: string
  source: string
  reviewedAt: string
  flks: Flk[]
}

export type AuthorityType = 'statute' | 'case' | 'regulation' | 'guidance'

export interface Authority {
  type: AuthorityType
  cite: string
  url?: string
}

export interface QuestionOption {
  key: string
  text: string
}

export interface QuestionReview {
  reviewer: string
  model?: string
  verdict: 'approve' | 'changes-requested' | 'reject'
  revision: number
  checkedAt: string
  notes?: string
}

export interface Question {
  schemaVersion: 1
  id: string
  revision: number
  flk: FlkId
  subject: string
  topics: string[]
  stem: string
  options: QuestionOption[]
  answer: string
  reasoning: string
  whyWrong?: Record<string, string>
  authorities: Authority[]
  lawAsOf: string
  specRef?: string
  difficulty?: 'foundation' | 'standard' | 'advanced'
  status: 'verified'
  createdAt?: string
  createdBy?: string
  verifiedAt?: string
  verification?: {
    approvals: number
    reviewers: string[]
    crossModelApprovals?: boolean | null
    lawCheckedAt?: string
    disputesResolved?: number
  }
}

export interface QuestionBank {
  bankVersion: string
  generatedAt?: string
  lastVerifiedAt?: string
  questions: Question[]
}

export type Scope =
  | { kind: 'all' }
  | { kind: 'flk'; flk: FlkId }
  | { kind: 'subject'; flk: FlkId; subject: string }
  | { kind: 'topic'; flk: FlkId; subject: string; topic: string }

export interface AnswerRecord {
  questionId: string
  chosen: string | null
  correct: boolean
  timeMs: number
  timedOut: boolean
}

export interface Attempt {
  id: string
  startedAt: number
  finishedAt: number
  scopeLabel: string
  limitMs: number
  questionIds: string[]
  answers: AnswerRecord[]
  correct: number
  total: number
  durationMs: number
}

export interface QuizSession {
  id: string
  startedAt: number
  scopeLabel: string
  questions: Question[]
  index: number
  answers: AnswerRecord[]
  limitMs: number
}

export interface QuestionStat {
  seen: number
  correct: number
  lastAt: number
}

export interface Settings {
  secondsPerQuestion: number
  smartMix: boolean
  theme: 'system' | 'light' | 'dark'
}

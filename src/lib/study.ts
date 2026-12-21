import type { Authority, FlkId, Taxonomy } from './types'

export type StudyToolType = 'flashcards' | 'chart' | 'flowchart' | 'guide'

export interface StudyToolBase {
  id: string
  flk: FlkId
  subject: string
  topic: string
  type: StudyToolType
  title: string
  summary: string
  difficulty: 'foundation' | 'standard' | 'advanced'
  lawAsOf: string
  authorities: Authority[]
}

export interface Flashcard {
  front: string
  back: string
}

export interface FlashcardsTool extends StudyToolBase {
  type: 'flashcards'
  content: {
    cards: Flashcard[]
  }
}

export interface ChartTool extends StudyToolBase {
  type: 'chart'
  content: {
    columns: string[]
    rows: string[][]
    note?: string
  }
}

export interface FlowchartStep {
  title: string
  detail: string
  branches?: string[]
}

export interface FlowchartTool extends StudyToolBase {
  type: 'flowchart'
  content: {
    steps: FlowchartStep[]
  }
}

export interface GuideSection {
  heading: string
  body: string
}

export interface GuideTool extends StudyToolBase {
  type: 'guide'
  content: {
    sections: GuideSection[]
  }
}

export type StudyTool = FlashcardsTool | ChartTool | FlowchartTool | GuideTool

export interface StudyToolsFile {
  schemaVersion: number
  version: string
  lawAsOf: string
  generatedAt?: string
  fingerprint?: string
  tools: StudyTool[]
}

export const TOOL_TYPE_LABELS: Record<StudyToolType, string> = {
  guide: 'Guide',
  chart: 'Chart',
  flowchart: 'Flowchart',
  flashcards: 'Flashcards',
}

export const TOOL_TYPE_ORDER: StudyToolType[] = ['guide', 'chart', 'flowchart', 'flashcards']

export interface SubjectStudySummary {
  tools: number
  topicsWithTools: number
  topicsWithAllTypes: number
  questions: number
}

export function toolsByTopic(tools: StudyTool[], flkId: FlkId, subjectId: string, topicId?: string): StudyTool[] {
  return tools.filter(
    (tool) =>
      tool.flk === flkId &&
      tool.subject === subjectId &&
      (topicId === undefined || tool.topic === topicId),
  )
}

export function subjectStudySummary(
  taxonomy: Taxonomy,
  tools: StudyTool[],
  flkId: FlkId,
  subjectId: string,
  questionCount: number,
): SubjectStudySummary | null {
  const subject = taxonomy.flks
    .find((f) => f.id === flkId)
    ?.subjects.find((s) => s.id === subjectId)
  if (!subject) return null
  const subjectTools = tools.filter((t) => t.flk === flkId && t.subject === subjectId)
  let topicsWithTools = 0
  let topicsWithAllTypes = 0
  for (const topic of subject.topics) {
    const present = new Set(
      subjectTools.filter((t) => t.topic === topic.id).map((t) => t.type),
    )
    if (present.size > 0) topicsWithTools += 1
    if (TOOL_TYPE_ORDER.every((type) => present.has(type))) topicsWithAllTypes += 1
  }
  return { tools: subjectTools.length, topicsWithTools, topicsWithAllTypes, questions: questionCount }
}

export function sortToolsForTopic(tools: StudyTool[]): StudyTool[] {
  return tools.slice().sort((a, b) => {
    const diff = TOOL_TYPE_ORDER.indexOf(a.type) - TOOL_TYPE_ORDER.indexOf(b.type)
    if (diff !== 0) return diff
    return a.title.localeCompare(b.title)
  })
}

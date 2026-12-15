/**
 * Which simulator practises a given bank question?
 *
 * The simulator scenarios name the bank question they teach (`questionId`), and the sections
 * already know their own id. This maps a question to `#/simulators/<section>?scene=<scenario>`,
 * so a learner who gets a question wrong can go straight to the tool that walks through it.
 */

export type SimulatorSection = 'client-account' | 'income-tax' | 'timeline'

export interface SimulatorLink {
  section: SimulatorSection
  label: string
  href: string
}

interface PracticeSource {
  section: SimulatorSection
  label: string
  /** Scenario id to open, keyed by the bank question id it practises. */
  scenes: Record<string, string>
}

/**
 * Kept in step with the question ids in ClientAccountSim's SCENARIOS and IncomeTaxSim's scenarios.
 * A question can now be practised in more than one scenario, so the map lists one scene per scenario
 * that carries it. A stale id simply yields no link.
 */
const SOURCES: PracticeSource[] = [
  {
    section: 'client-account',
    label: 'Practise this in the client account simulator',
    scenes: {
      'flk2-solicitors-accounts-0001': 'q0001',
      'flk2-solicitors-accounts-0008': 'q0008',
      'flk2-solicitors-accounts-0009': 'q0009',
      'flk2-solicitors-accounts-0007': 'q0007',
    },
  },
  {
    section: 'income-tax',
    label: 'Practise this in the income tax calculator',
    scenes: {
      'flk1-business-law-and-practice-0002': 'a',
      // 0004 and 0016 are both practised on scenario B, whose figures each of them uses.
      'flk1-business-law-and-practice-0004': 'b',
      'flk1-business-law-and-practice-0016': 'b',
      'flk1-business-law-and-practice-0003': 'c',
      'flk1-business-law-and-practice-0006': 'd',
      'flk1-business-law-and-practice-0005': 'e',
      'flk1-business-law-and-practice-0018': 'f',
    },
  },
]

/** The simulator (and scene) that practises this question, if there is one. */
export function simulatorFor(questionId: string): SimulatorLink | undefined {
  for (const source of SOURCES) {
    const scene = source.scenes[questionId]
    if (scene) {
      // A scene can carry more than one question, so name the one the reader was sent from. The
      // simulator reads `question` and falls back to its first question when it is absent.
      return {
        section: source.section,
        label: source.label,
        href: `#/simulators/${source.section}?scene=${scene}&question=${questionId}`,
      }
    }
  }
  return undefined
}

/**
 * The question id asked for alongside the scene (`...?scene=b&question=<id>`), if one was given.
 * Returns undefined when the link carries no question, so a simulator opens its own default.
 */
export function requestedQuestion(): string | undefined {
  const hash = typeof window === 'undefined' ? '' : window.location.hash
  const query = hash.split('?')[1] ?? ''
  const question = new URLSearchParams(query).get('question')
  if (!question || !/^[a-z0-9-]+-\d{4}$/.test(question)) return undefined
  return question
}

/**
 * The scenario asked for in the link (`#/simulators/income-tax?scene=c`), if it is a real one.
 * A deep link from question feedback lands on the scenario that practises that question.
 */
export function requestedScene<T extends string>(valid: readonly T[]): T | undefined {
  const hash = typeof window === 'undefined' ? '' : window.location.hash
  const query = hash.split('?')[1] ?? ''
  const scene = new URLSearchParams(query).get('scene')
  return scene && (valid as readonly string[]).includes(scene) ? (scene as T) : undefined
}

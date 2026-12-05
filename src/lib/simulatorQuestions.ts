import simulatorQuestions from '../generated/simulator-questions.json'

export interface SimulatorQuestion {
  id: string
  verified: boolean
  stem: string
  options: Array<{ key: string; text: string }>
  answer: string
  reasoning: string
  whyWrong: Record<string, string>
  lawAsOf: string
}

/**
 * A simulator scenario names the bank question it practises, and the text comes from the same
 * build as the quiz. The alternative — copying the question into the component — is how a
 * simulator and the bank drift apart, with the scenario teaching a figure the bank no longer uses.
 *
 * Pending questions are included here, labelled as in review, so a scenario can be practised while
 * its question is still being verified. The quiz itself still reads only verified questions.
 */
const questions = (simulatorQuestions as unknown as { questions: SimulatorQuestion[] }).questions
const byId = new Map(questions.map((question) => [question.id, question]))

export function simulatorQuestion(id: string | undefined): SimulatorQuestion | undefined {
  if (!id) return undefined
  return byId.get(id)
}

import simulatorQuestions from '../generated/simulator-questions.json'
import type { StepNotes } from '../simulators/components/QuestionShell'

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

/**
 * How each option of a simulator question fails, written for the scenario it is taught with.
 *
 * These annotate the bank; they never replace it. The option text, the answer key and the whyWrong
 * entries always come from the bank, so if an annotation drifts the bank is right and the annotation
 * is the error to fix. `step` names the clause of the option that does the work, `verdict` says how
 * that step fares on the scenario's figures, and `figures` carries the arithmetic on its own line so
 * it can be read at a glance. The approved answer is never annotated.
 */
const NOTES: Record<string, StepNotes> = {
  // Scenario A - sole trader, 60,000 profit.
  'flk1-business-law-and-practice-0002': {
    A: { step: 'only the basic rate band is charged on her profits', verdict: 'This stops at 37,700 of taxable income and ignores the 9,730 that falls into the higher band.', figures: 'taxable 47,430: 37,700 at 20% + 9,730 at 40%' },
    C: { step: 'income tax and Class 4 national insurance are both payable', verdict: 'This is tax and national insurance added together; the question asks for income tax alone.', figures: '11,432 + 2,456.60 = 13,888.60' },
    D: { step: 'the higher rate applies to all of her income above the personal allowance', verdict: 'The first 37,700 above the allowance is at 20 per cent, so applying 40 per cent to all of it overstates the tax.', figures: '47,430 at 40% = 18,972 against 11,432' },
    E: { step: 'the higher rate applies above the personal allowance and Class 4 is added', verdict: 'It repeats the error in D and adds national insurance the question did not ask for.' },
  },
  // Scenario C - the 110,000 taper.
  'flk1-business-law-and-practice-0003': {
    A: { step: 'the personal allowance remains at 12,570 pounds', verdict: 'An adjusted net income of 110,000 is inside the taper zone, so the allowance falls.', figures: '110,000 - 100,000 = 10,000; 10,000 / 2 = 5,000; 12,570 - 5,000 = 7,570' },
    C: { step: 'income tax and Class 4 national insurance are both charged on the profit', verdict: 'This adds national insurance, which the question did not ask for, so it answers a different question.' },
    D: { step: 'the higher rate applies to all income above the personal allowance', verdict: 'The basic band still sits between the allowance and 37,700, so not every pound above the allowance is at 40 per cent.' },
    E: { step: 'the bands are applied without deducting an allowance', verdict: 'The allowance is applied before the bands in every year, tapered or not.' },
  },
  // Scenario B - director, salary and dividends.
  'flk1-business-law-and-practice-0004': {
    B: { step: 'the dividends are taxed at the dividend rates without any nil-rate allowance', verdict: 'The dividend allowance of 500 pounds covers the first 500 at nil rate, so leaving it out overstates the tax.' },
    C: { step: 'all of the dividends are taxed at the dividend upper rate', verdict: 'Only the part above the higher rate limit bears the upper dividend rate, and the salary has not filled the bands.' },
    D: { step: 'the dividends are taxed as non-savings income at the higher rate', verdict: 'Dividends are charged as dividends at dividend rates, not as earnings at 40 per cent.' },
    E: { step: 'income tax and Class 1 national insurance are both payable', verdict: 'This is the total of tax and national insurance, which the question did not ask for.' },
  },
  // Scenario E - Gift Aid and the extended bands.
  'flk1-business-law-and-practice-0005': {
    B: { step: 'the donation reduces her allowance but the rate limits stay at 37,700 and 125,140 pounds', verdict: 'A Gift Aid donation extends both limits by the grossed-up amount, so they cannot stay where they were.' },
    C: { step: 'the donation is ignored and the allowance still tapers from 12,570 pounds to 7,570 pounds', verdict: 'The donation is not ignored: it lowers adjusted net income, which changes the taper.' },
    D: { step: 'income tax and Class 4 national insurance are both charged on the profit', verdict: 'This adds national insurance, which the question did not ask for.' },
    E: { step: 'the donation is treated as 2,000 pounds rather than 2,500 pounds', verdict: 'The grossed-up figure is 2,500, so using the net 2,000 understates both effects.' },
  },
  // Scenario D - savings and the personal savings allowance.
  'flk1-business-law-and-practice-0006': {
    B: { step: 'the interest is covered by the personal savings allowance in full', verdict: 'The allowance is 1,000 pounds, so 2,000 pounds of the interest stays taxable.' },
    C: { step: 'all of the interest is taxed at the basic rate with no savings allowance', verdict: 'The first 1,000 pounds is taxed at nil rate, so charging all 3,000 at 20 per cent is too much.' },
    D: { step: 'income tax and Class 1 national insurance are both payable', verdict: 'This answers a question about tax plus national insurance, not the income tax alone.' },
    E: { step: 'the personal savings allowance for a basic rate taxpayer is 500 pounds', verdict: 'The 500 pound allowance is for higher rate taxpayers; at 30,000 she is a basic rate taxpayer.' },
  },
  // Personal savings allowance falling with the band.
  'flk1-business-law-and-practice-0027': {
    A: { step: 'no part of the interest falls within her personal savings allowance', verdict: 'A higher rate taxpayer still has an allowance; it is 500 pounds rather than 1,000.' },
    B: { step: 'her personal savings allowance is 1,000 pounds', verdict: 'The 1,000 pound allowance applies only to basic rate taxpayers.' },
    C: { step: 'the remaining 3,500 pounds is taxed at 20 per cent', verdict: 'Interest above the allowance is charged at her marginal rate, which here is 40 per cent.' },
    E: { step: 'the interest is taxed at a savings higher rate of 36 per cent', verdict: 'There is no separate higher savings rate; the ordinary higher rate applies above the allowance.' },
  },
  // Gift Aid extending the basic band.
  'flk1-business-law-and-practice-0028': {
    B: { step: 'the higher rate begins at 50,270 pounds of taxable income in total', verdict: 'The band is measured in taxable income, so the 12,570 allowance is added to the widened 42,700, giving 55,270.' },
    C: { step: 'the taxable income falls to 55,000 pounds and the basic rate band stays at 37,700', verdict: 'A Gift Aid donation is not deducted from income, and it does move the band.' },
    D: { step: 'the 4,000 pounds actually given widens the basic rate band to 41,700', verdict: 'The band widens by the grossed-up 5,000, not by the 4,000 net paid.' },
    E: { step: 'the taxable income falls to 56,000 pounds', verdict: 'The donation does not reduce taxable income; it changes the width of the bands.' },
  },
  // Director with a salary and dividends, the dividend rates split across two bands.
  'flk1-business-law-and-practice-0016': {
    A: { step: 'the dividends above the 500 pound allowance are all charged at the upper dividend rate', verdict: 'The salary has not filled the basic band, so part of the dividends is still at the dividend basic rate.' },
    C: { step: 'all of the income is taxed at 20 per cent after the personal allowance', verdict: 'Dividends are not ordinary income; they are charged at dividend rates.' },
    D: { step: 'the dividends above the allowance are all charged at the 10.75 per cent dividend basic rate', verdict: 'The dividends cross into the higher rate band, where the dividend upper rate applies to the part above it.' },
    E: { step: 'the dividends are taxed first and Class 1 national insurance is added', verdict: 'Dividends are the top slice, and the question asks for income tax alone, so neither step belongs.' },
  },
  // Scenario F - salary and employee national insurance.
  // The bank question keys 14,642.32 and the calculator, working in pence, shows 14,642.60: a 28p
  // gap from a different rounding basis. The annotations below therefore name the bands and never
  // the total, so a reader is never shown two figures for the same answer.
  'flk1-business-law-and-practice-0018': {
    A: { step: 'the whole of the taxable pay is charged at the basic rate', verdict: 'Taxable pay above 37,700 bears 40 per cent, so the whole cannot be inside the basic band.' },
    B: { step: 'Class 1 is charged at 8 per cent on every pound above the personal allowance', verdict: 'Class 1 starts at the primary threshold, which sits above the personal allowance, so this overcharges.' },
    C: { step: 'income tax is charged correctly but Class 1 is charged at 8 per cent on every pound of salary above the personal allowance', verdict: 'The income tax is right; the national insurance is not, because the 8 per cent band ends at the upper earnings limit.' },
    E: { step: 'Class 1 is charged at 8 per cent from the primary threshold to the top of the salary', verdict: 'The 8 per cent band ends at the upper earnings limit; above it the employee rate is 2 per cent.' },
  },
}

export function stepNotes(id: string | undefined): StepNotes | undefined {
  return id ? NOTES[id] : undefined
}

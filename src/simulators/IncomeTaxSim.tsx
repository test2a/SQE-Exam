import { useState } from 'react'
import { simulatorQuestion, stepNotes } from '../lib/simulatorQuestions'
import { QuestionShell } from './components/QuestionShell'
import { requestedQuestion } from '../lib/simulatorLinks'
import './incomeTax.css'

const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const CHECKED_LABEL = '5 December 2026'

const formatPence = (pence: number): string => GBP.format(pence / 100)

/**
 * A question the calculator can fill from.
 *
 * `inputs` are the figures the question is about; the calculator loads them the moment the question
 * is opened and works out the rest. `checked` is what the figures were recomputed to at the date
 * below, so a change to the rates shows up as a warning rather than silently passing. `method` is the
 * arithmetic in steps, so the reader sees where each option's own method parts company with it.
 */
interface TaxCase {
  questionId: string
  title: string
  note?: string
  inputs: Record<string, number>
  checked: Record<string, number>
  method: string[]
  law: string
}

/**
 * The cases the calculator can fill from.
 *
 * Only questions whose facts these six fields can express belong here. A question about capital
 * allowances, the trading allowance or benefits in kind is a proper question but cannot be filled
 * from this calculator honestly, so it stays in the bank and is not offered here.
 */
const CASES: TaxCase[] = [
  {
    questionId: 'flk1-business-law-and-practice-0002',
    title: 'Sole trader: income tax on trading profit',
    note: 'The profit fills the basic band and spills into the higher rate.',
    inputs: { tradingProfit: 6000000 },
    checked: { totalIncome: 6000000, personalAllowance: 1257000, taxableIncome: 4743000, incomeTax: 1143200, class1: 0, class4: 245660, total: 1388860 },
    method: ['Taxable profit 60,000 less the allowance 12,570 is 47,430.', 'The first 37,700 is at 20 per cent: 7,540.', 'The remaining 9,730 is at 40 per cent: 3,892.', 'Income tax is 11,432; Class 4 is 2,456.60.'],
    law: 'Basic 20% to 37,700; higher 40% above; Class 4 at 6% between the lower and upper profits limits, then 2%.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0003',
    title: 'The 110,000 taper',
    note: 'The allowance falls by 1 for every 2 above 100,000.',
    inputs: { tradingProfit: 11000000 },
    checked: { totalIncome: 11000000, personalAllowance: 757000, taxableIncome: 10243000, incomeTax: 3343200, class1: 0, class4: 345660, total: 3688860 },
    method: ['Adjusted net income is 110,000, so 10,000 is above 100,000.', 'The allowance falls by half of that: 5,000, leaving 7,570.', 'Taxable income is 102,430: 37,700 at 20 per cent and 64,730 at 40 per cent.', 'Income tax is 33,432.'],
    law: 'Personal allowance 12,570 tapered above 100,000 and exhausted at 125,140.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0004',
    title: 'Director: salary and dividends across two rates',
    note: 'The salary fills part of the basic band; the dividends are the top slice.',
    inputs: { employment: 4500000, dividends: 4000000 },
    checked: { totalIncome: 8500000, personalAllowance: 1257000, taxableIncome: 7243000, incomeTax: 1941476, class1: 259440, class4: 0, total: 2200916 },
    method: ['Salary taxable 32,430 at 20 per cent is 6,486.', 'Dividends taxable 39,500: the first 500 at the dividend nil rate.', 'The remaining 39,000 fills the basic band and spills into 35.75 per cent.', 'Class 1 on the salary is 2,594.40.'],
    law: 'Dividend allowance 500 at nil; dividend rates 10.75, 35.75 and 39.35; Class 1 at 8% then 2%.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0016',
    title: 'Director: dividends on a smaller sum',
    note: 'The same director, with less dividend.',
    inputs: { employment: 4500000, dividends: 2500000 },
    checked: { totalIncome: 7000000, personalAllowance: 1257000, taxableIncome: 5743000, incomeTax: 1405226, class1: 259440, class4: 0, total: 1664666 },
    method: ['Salary taxable 32,430 at 20 per cent is 6,486.', 'The dividend allowance 500 uses band space at 0 per cent.', 'The rest of the unused basic band bears 10.75 per cent, and the balance 35.75 per cent.'],
    law: 'Dividends are the top slice; the dividend allowance is a 0% rate that still consumes band space.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0005',
    title: 'Gift Aid: the allowance and the extended bands',
    note: 'The donation is not deducted; it moves the taper and widens both bands.',
    inputs: { tradingProfit: 11000000, giftAid: 200000 },
    checked: { totalIncome: 11000000, personalAllowance: 882000, taxableIncome: 10118000, incomeTax: 3243200, class1: 0, class4: 345660, total: 3588860 },
    method: ['Gift Aid of 2,000 net grosses up to 2,500.', 'Adjusted net income 107,500 leaves the allowance at 8,820.', 'Both rate limits widen by 2,500.', 'Class 4 is 3,456.60.'],
    law: 'Gift Aid paid net is grossed up by 1.25 and extends both rate limits by the gross amount.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0028',
    title: 'Gift Aid on a salary: the widened basic band',
    note: 'The basic band grows to 42,700, so the higher rate begins at 55,270 of total income.',
    inputs: { employment: 6000000, giftAid: 400000 },
    checked: { totalIncome: 6000000, personalAllowance: 1257000, taxableIncome: 4743000, incomeTax: 1043200, class1: 321060, class4: 0, total: 1364260 },
    method: ['Gift Aid of 4,000 net grosses up to 5,000.', 'The basic limit rises from 37,700 to 42,700.', 'Taxable pay 47,430: 42,700 at 20 per cent is 8,540, and 4,730 at 40 per cent is 1,892.', 'Income tax is 10,432.'],
    law: 'ITA 2007 s 414(2): the donation extends the basic limit by the grossed-up amount.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0006',
    title: 'Savings: the personal savings allowance',
    note: 'A basic rate taxpayer: 1,000 of interest at nil, the rest at 20 per cent.',
    inputs: { employment: 3000000, savings: 300000 },
    checked: { totalIncome: 3300000, personalAllowance: 1257000, taxableIncome: 2043000, incomeTax: 388600, class1: 139440, class4: 0, total: 528040 },
    method: ['Salary taxable 17,430 at 20 per cent is 3,486.', 'The first 1,000 of interest is at the savings nil rate.', 'The remaining 2,000 is at 20 per cent: 400.'],
    law: 'Personal savings allowance 1,000 at basic rate, 500 at higher, nil at additional.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0027',
    title: 'Savings: the allowance falls to 500 at higher rate',
    note: 'A higher rate taxpayer: 500 of interest at nil, and the balance at 40 per cent.',
    inputs: { employment: 6000000, savings: 400000 },
    checked: { totalIncome: 6400000, personalAllowance: 1257000, taxableIncome: 5143000, incomeTax: 1283200, class1: 321060, class4: 0, total: 1604260 },
    method: ['The highest rate reached is the higher rate, so the allowance is 500.', 'Salary tax is 11,432.', 'Of the 4,000 of interest, 3,500 is at 40 per cent: 1,400.', 'Income tax is 12,832.'],
    law: 'The allowance depends on the highest rate reached, not on the kind of taxpayer in the abstract.',
  },
  {
    questionId: 'flk1-business-law-and-practice-0018',
    title: 'Salary and employee Class 1',
    note: 'Class 1 runs from the primary threshold to the upper earnings limit, then falls to 2 per cent.',
    inputs: { employment: 6000000 },
    checked: { totalIncome: 6000000, personalAllowance: 1257000, taxableIncome: 4743000, incomeTax: 1143200, class1: 321060, class4: 0, total: 1464260 },
    method: ['Taxable pay 47,430: 37,700 at 20 per cent and 9,730 at 40 per cent.', 'Class 1: 37,700 at 8 per cent is 3,016, and 9,730 at 2 per cent is 194.60.', 'The total is 14,642.60 on a whole-pence annual basis.'],
    law: 'Class 1 at 8% between 12,570 and 50,270, then 2%; savings and dividends attract no national insurance.',
  },
]

const CASE_BY_QUESTION = new Map(CASES.map((item) => [item.questionId, item]))

const FIELD_NAMES: Record<string, string> = {
  tradingProfit: 'Trading profit',
  employment: 'Employment income',
  savings: 'Savings interest',
  dividends: 'Dividends',
  pension: 'Pension contribution (net paid)',
  giftAid: 'Gift Aid donation (net paid)',
}

const RESULT_NAMES: Record<string, string> = {
  totalIncome: 'Total income',
  personalAllowance: 'Personal allowance',
  taxableIncome: 'Taxable income',
  incomeTax: 'Income tax',
  class1: 'Class 1 NIC',
  class4: 'Class 4 NIC',
  total: 'Total',
}

export function IncomeTaxSim() {
  // The reader opens a question and the calculator fills in its figures. A feedback link can name the
  // question it came from; otherwise the first case opens.
  const [selectedId, setSelectedId] = useState<string>(() => {
    const asked = requestedQuestion()
    return asked && CASE_BY_QUESTION.has(asked) ? asked : CASES[0].questionId
  })
  const [showMethod, setShowMethod] = useState(true)

  const scenario = CASE_BY_QUESTION.get(selectedId) ?? CASES[0]
  const question = simulatorQuestion(scenario.questionId)

  return (
    <div className="it-root">
      <header className="sim-card it-head">
        <div>
          <p className="it-eyebrow">SQE1 FLK1 · Business taxation</p>
          <h2>Income tax questions, worked on the figures</h2>
          <p className="sim-note">
            2026/27 (6 April 2026 to 5 April 2027) · England and Wales. Scottish rates and bands are not used.
            {' '}Rates checked {CHECKED_LABEL}. Teaching calculator, not tax advice, not SRA material.
          </p>
        </div>
        <div className="it-head-badges">
          <span className="sim-badge good">Verified · {CHECKED_LABEL}</span>
          <span className="sim-badge">England and Wales</span>
        </div>
      </header>

      <div className="it-layout it-layout-single">
        <section className="sim-card it-stack">
          <h2 className="it-list-title">Practice questions</h2>
          <p className="sim-note">Pick a question. Its figures are filled in below, with the working and the answer.</p>
          <div className="it-question-list" role="group" aria-label="Practice questions">
            {CASES.map((item) => {
              const present = simulatorQuestion(item.questionId) !== undefined
              return (
                <button
                  key={item.questionId}
                  type="button"
                  className="it-question-pick it-question-pick-wide"
                  aria-pressed={item.questionId === selectedId}
                  onClick={() => setSelectedId(item.questionId)}
                >
                  <span className="it-question-pick-name">{item.title}</span>
                  {item.note && <span className="it-question-pick-note">{item.note}</span>}
                  {!present && <span className="it-question-pick-note">not in this build</span>}
                </button>
              )
            })}
          </div>

          <div className="it-filled-wrap">
            <table className="sim-table it-filled">
              <caption>Figures filled in from this question</caption>
              <thead><tr><th scope="col">Figure</th><th scope="col" className="num">Amount</th></tr></thead>
              <tbody>
                {Object.entries(scenario.inputs).map(([key, pence]) => (
                  <tr key={key}><td>{FIELD_NAMES[key] ?? key}</td><td className="num">{formatPence(pence)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="sim-note it-law">Rule applied: {scenario.law}</p>
          </div>

          {question ? (
            <QuestionShell
              key={scenario.questionId}
              question={question}
              notes={stepNotes(scenario.questionId)}
              name={`it-answer-${scenario.questionId}`}
              context={scenario.title}
            />
          ) : (
            <p className="sim-note it-question-missing">
              The bank question {scenario.questionId} is not in the current build of the question data, so no practice question is shown. The figures above still load.
            </p>
          )}

          <button type="button" className="sim-button" onClick={() => setShowMethod((value) => !value)}>
            {showMethod ? 'Hide the working' : 'Show the working'}
          </button>
          {showMethod && (
            <div className="it-filled-wrap it-expected">
              <table className="sim-table">
                <caption>What the figures come to</caption>
                <thead><tr><th scope="col">Item</th><th scope="col" className="num">Figure</th></tr></thead>
                <tbody>
                  {Object.entries(scenario.checked).map(([key, pence]) => (
                    <tr key={key}><td>{RESULT_NAMES[key] ?? key}</td><td className="num">{formatPence(pence)}</td></tr>
                  ))}
                </tbody>
              </table>
              <ol className="it-method">
                {scenario.method.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <p className="sim-note">Recomputed in whole pence, slice by slice, on {CHECKED_LABEL}. An option that differs from these figures differs because its method differs, not because of rounding.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

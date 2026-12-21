import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import taxonomyJson from './generated/taxonomy.json'
import bankJson from './generated/questions.json'
import studyJson from './generated/study-tools.json'
import type { Attempt, QuestionBank, QuizSession, Scope, Settings, Taxonomy } from './lib/types'
import type { StudyToolsFile } from './lib/study'
import { filterQuestions, pickQuestions, scopeLabel, shuffle } from './lib/bank'
import { navigate, useRoute } from './lib/router'
import {
  clearAttempts,
  getAttempt,
  libraryStats,
  loadAttempts,
  loadQuestionStats,
  loadSettings,
  recordQuestionStats,
  saveAttempt,
  saveSettings,
} from './lib/storage'
import { Layout } from './components/Layout'
import { Home } from './screens/Home'
import { PracticeSetup } from './screens/PracticeSetup'
import { Quiz } from './screens/Quiz'
import { Results } from './screens/Results'
import { History } from './screens/History'
import { About } from './screens/About'
import { Simulators } from './screens/Simulators'
import { Study } from './screens/Study'
import { ClientAccountSim } from './simulators/ClientAccountSim'
import { IncomeTaxSim } from './simulators/IncomeTaxSim'
import { TimelineSim } from './simulators/TimelineSim'

const taxonomy = taxonomyJson as unknown as Taxonomy
const bank = bankJson as unknown as QuestionBank
const study = studyJson as unknown as StudyToolsFile

export default function App() {
  const route = useRoute()
  const [session, setSession] = useState<QuizSession | null>(null)
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [attempts, setAttempts] = useState<Attempt[]>(() => loadAttempts())
  const [stats, setStats] = useState(() => loadQuestionStats())

  const library = useMemo(() => libraryStats(attempts, stats), [attempts, stats])
  const screen = route.parts[0] ?? 'home'

  useEffect(() => {
    // The theme is owned by the header toggle (useTheme). Preserve whatever it
    // last stored so saving a timer change cannot roll the theme back.
    saveSettings({ ...settings, theme: loadSettings().theme })
  }, [settings])

  useEffect(() => {
    if (screen === 'quiz' && !session) navigate('practice')
  }, [screen, session])

  const startSession = useCallback(
    (scope: Scope, count: number) => {
      const pool = filterQuestions(bank.questions, scope)
      const picked = pickQuestions(pool, Math.min(count, pool.length), stats, settings.smartMix)
      if (picked.length === 0) return
      setSession({
        id: `s_${Date.now().toString(36)}`,
        startedAt: Date.now(),
        scopeLabel: scopeLabel(taxonomy, scope),
        questions: picked,
        index: 0,
        answers: [],
        limitMs: settings.secondsPerQuestion * 1000,
      })
      navigate('quiz')
    },
    [settings.smartMix, settings.secondsPerQuestion, stats],
  )

  const answerQuestion = useCallback((record: Attempt['answers'][number]) => {
    setSession((current) => {
      if (!current || current.answers[current.index]) return current
      return { ...current, answers: [...current.answers, record] }
    })
  }, [])

  const finishSession = useCallback(() => {
    if (!session) return
    const finishedAt = Date.now()
    const correct = session.answers.filter((a) => a.correct).length
    const attempt: Attempt = {
      id: `a_${finishedAt.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      startedAt: session.startedAt,
      finishedAt,
      scopeLabel: session.scopeLabel,
      limitMs: session.limitMs,
      questionIds: session.questions.map((q) => q.id),
      answers: session.answers,
      correct,
      total: session.questions.length,
      durationMs: finishedAt - session.startedAt,
    }
    saveAttempt(attempt)
    recordQuestionStats(attempt)
    setAttempts(loadAttempts())
    setStats(loadQuestionStats())
    setSession(null)
    navigate(`results/${attempt.id}`)
  }, [session])

  const nextQuestion = useCallback(() => {
    if (!session) return
    if (session.index + 1 >= session.questions.length) {
      finishSession()
      return
    }
    setSession({ ...session, index: session.index + 1 })
  }, [session, finishSession])

  const exitSession = useCallback(() => {
    setSession(null)
    navigate('practice')
  }, [])

  const retryMissed = useCallback((attempt: Attempt) => {
    const missed = new Set(attempt.answers.filter((a) => !a.correct).map((a) => a.questionId))
    const questions = bank.questions.filter((q) => missed.has(q.id))
    if (questions.length === 0) return
    setSession({
      id: `s_${Date.now().toString(36)}`,
      startedAt: Date.now(),
      scopeLabel: 'Missed questions',
      questions: shuffle(questions),
      index: 0,
      answers: [],
      limitMs: attempt.limitMs,
    })
    navigate('quiz')
  }, [])

  const clearHistory = useCallback(() => {
    clearAttempts()
    setAttempts([])
    setStats(loadQuestionStats())
  }, [])

  let content: ReactNode

  switch (screen) {
    case 'practice':
      content = (
        <PracticeSetup
          taxonomy={taxonomy}
          questions={bank.questions}
          settings={settings}
          onSettingsChange={setSettings}
          initialFlk={route.parts[1]}
          initialSubject={route.parts[2]}
          initialTopic={route.parts[3]}
          onStart={startSession}
        />
      )
      break
    case 'quiz':
      content = session ? (
        <Quiz
          session={session}
          taxonomy={taxonomy}
          onAnswer={answerQuestion}
          onNext={nextQuestion}
          onExit={exitSession}
        />
      ) : null
      break
    case 'results': {
      const attempt = route.parts[1] ? getAttempt(route.parts[1]) : undefined
      content = (
        <Results
          attempt={attempt}
          taxonomy={taxonomy}
          questions={bank.questions}
          onRetryMissed={retryMissed}
        />
      )
      break
    }
    case 'history':
      content = <History attempts={attempts} onClear={clearHistory} />
      break
    case 'study':
      content = (
        <Study
          taxonomy={taxonomy}
          study={study}
          questions={bank.questions}
          flkId={route.parts[1]}
          subjectId={route.parts[2]}
          topicId={route.parts[3]}
          query={route.query}
          onStart={startSession}
        />
      )
      break
    case 'simulators': {
      const which = route.parts[1] ?? 'client-account'
      content = (
        <Simulators active={which}>
          {(id) =>
            id === 'income-tax' ? (
              <IncomeTaxSim />
            ) : id === 'timeline' ? (
              <TimelineSim />
            ) : (
              <ClientAccountSim />
            )
          }
        </Simulators>
      )
      break
    }
    case 'about':
      content = <About taxonomy={taxonomy} bank={bank} />
      break
    case 'home':
    default:
      content = (
        <Home
          taxonomy={taxonomy}
          bank={bank}
          attempts={attempts}
          library={library}
        />
      )
      break
  }

  return (
    <Layout active={screen} questionCount={bank.questions.length}>
      {content}
    </Layout>
  )
}

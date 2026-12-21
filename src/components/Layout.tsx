import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { navigate } from '../lib/router'
import {
  applyUpdate,
  checkForUpdates,
  dismissOfflineReady,
  dismissUpdate,
  usePwaState,
} from '../lib/pwa'
import { useInstallPrompt, useOnline, useTheme } from '../lib/useTheme'

const REPO_URL = 'https://github.com/test2a/SQE-Exam'

const NAV = [
  { id: 'practice', label: 'Practice' },
  { id: 'study', label: 'Study' },
  { id: 'simulators', label: 'Simulators' },
  { id: 'history', label: 'History' },
  { id: 'about', label: 'About' },
]

export function Layout({
  active,
  questionCount,
  children,
}: {
  active: string
  questionCount: number
  children: ReactNode
}) {
  const online = useOnline()
  const { theme, cycle } = useTheme()
  const { canInstall, install } = useInstallPrompt()
  const { needRefresh, offlineReady, checking, message } = usePwaState()

  useEffect(() => {
    if (!offlineReady) return
    const timer = window.setTimeout(dismissOfflineReady, 6000)
    return () => window.clearTimeout(timer)
  }, [offlineReady])

  const themeLabel = theme === 'system' ? 'Auto' : theme === 'light' ? 'Light' : 'Dark'

  return (
    <div className={active === 'quiz' ? 'app-shell quiz-mode' : 'app-shell'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header-inner">
          <button className="brand" type="button" onClick={() => navigate('home')} aria-label="SQE Exam home">
            <span className="brand-mark" aria-hidden="true">
              SQE
            </span>
            <span className="brand-text">
              <span className="brand-name">Exam</span>
              <span className="brand-sub">FLK1 · FLK2</span>
            </span>
          </button>

          <nav className="site-nav" aria-label="Main">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#/${item.id}`}
                className={active === item.id ? 'nav-link active' : 'nav-link'}
                aria-current={active === item.id ? 'page' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-tools">
            {!online ? (
              <span className="pill pill-offline" title="You are offline. The app still works.">
                Offline
              </span>
            ) : null}
            {canInstall ? (
              <button className="tool-button install-button" type="button" onClick={install}>
                <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                  <path
                    d="M12 3v11m0 0 4-4m-4 4-4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="hide-sm">Install</span>
              </button>
            ) : null}
            <button
              className="tool-button"
              type="button"
              onClick={cycle}
              title={`Theme: ${themeLabel}`}
              aria-label={`Theme: ${themeLabel}. Change theme`}
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                  <path
                    d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : theme === 'light' ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                  <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                  <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M12 4v16" stroke="currentColor" strokeWidth="1.7" />
                </svg>
              )}
              <span className="hide-sm">{themeLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {needRefresh ? (
        <div className="update-banner" role="status">
          <div className="update-banner-inner">
            <p>
              <strong>A newer version is ready.</strong> The app keeps working offline until you
              update.
            </p>
            <div className="update-actions">
              <button className="btn btn-small btn-primary" type="button" onClick={applyUpdate}>
                Update now
              </button>
              <button className="btn btn-small btn-ghost" type="button" onClick={dismissUpdate}>
                Later
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {offlineReady && !needRefresh ? (
        <div className="toast" role="status">
          Saved for offline use. You can close this tab and come back without a connection.
        </div>
      ) : null}

      <main id="main" className="site-main">
        {children}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-mark">SQE Exam</span>
            <span className="footer-meta">
              {questionCount} verified question{questionCount === 1 ? '' : 's'} · AGPL-3.0
            </span>
          </div>
          <p className="footer-note">
            Independent study aid. Not affiliated with the SRA or Kaplan. Practice only — not legal
            advice.
          </p>
          <div className="footer-contribute">
            <p>
              <strong>Help improve this app.</strong> Add questions, fix a citation or improve the
              interface — by hand, or by pointing your own AI agent at the repository. Every question
              needs two independent reviews, so there is a clear place to start.
            </p>
            <div className="footer-cta">
              <a className="btn btn-small btn-primary" href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">
                Contribute on GitHub
              </a>
              <a className="btn btn-small btn-ghost" href={`${REPO_URL}/blob/master/AGENTS.md`} target="_blank" rel="noreferrer">
                Brief your AI agent
              </a>
            </div>
          </div>
          <div className="footer-links">
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              Source &amp; question bank
            </a>
            <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">
              Report a problem
            </a>
            <button
              className="link-button"
              type="button"
              onClick={checkForUpdates}
              disabled={checking}
            >
              {checking ? 'Checking…' : 'Check for updates'}
            </button>
            {message ? <span className="footer-message">{message}</span> : null}
          </div>
        </div>
      </footer>
    </div>
  )
}

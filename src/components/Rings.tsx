export function TimerRing({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const clamped = Math.max(0, Math.min(totalMs, remainingMs))
  const fraction = totalMs > 0 ? clamped / totalMs : 0
  const tone = fraction <= 0.12 ? 'danger' : fraction <= 0.33 ? 'warn' : 'ok'
  const seconds = Math.ceil(clamped / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  const radius = 26
  const circumference = 2 * Math.PI * radius

  return (
    <div
      className={`timer timer-${tone}`}
      role="timer"
      aria-label={`${seconds} seconds remaining`}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="timer-track" cx="32" cy="32" r={radius} />
        <circle
          className="timer-progress"
          cx="32"
          cy="32"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
        />
      </svg>
      <span className="timer-text">
        {minutes}:{String(remainder).padStart(2, '0')}
      </span>
    </div>
  )
}

export function ScoreRing({
  value,
  label,
  caption,
  size = 'large',
}: {
  value: number
  label: string
  caption?: string
  size?: 'large' | 'small'
}) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const pct = Math.max(0, Math.min(1, value))
  const tone = pct >= 0.7 ? 'good' : pct >= 0.5 ? 'mid' : 'low'

  return (
    <div className={`score-ring score-ring-${size} score-ring-${tone}`}>
      <svg viewBox="0 0 124 124" aria-hidden="true">
        <circle className="score-track" cx="62" cy="62" r={radius} />
        <circle
          className="score-value"
          cx="62"
          cy="62"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
        />
      </svg>
      <div className="score-center">
        <strong>{label}</strong>
        {caption ? <span>{caption}</span> : null}
      </div>
    </div>
  )
}

export function Bar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'good' | 'low' }) {
  return (
    <div className="bar" aria-hidden="true">
      <span className={`bar-fill bar-${tone}`} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

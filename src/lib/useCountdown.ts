import { useEffect, useRef, useState } from 'react'

/**
 * Deadline-based countdown. Restarts whenever `key` changes or `running`
 * flips from false to true. Freezes (keeps its last value) when stopped,
 * and recomputes from wall-clock time after the tab is backgrounded.
 */
export function useCountdown(durationMs: number, key: string, running: boolean): number {
  const [left, setLeft] = useState(durationMs)
  const startRef = useRef(0)

  useEffect(() => {
    if (!running) return
    startRef.current = Date.now()
    setLeft(durationMs)

    const tick = () => setLeft(Math.max(0, durationMs - (Date.now() - startRef.current)))
    tick()
    const id = window.setInterval(tick, 200)
    const onVisibility = () => tick()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [durationMs, key, running])

  return left
}

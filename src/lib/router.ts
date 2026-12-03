import { useEffect, useState } from 'react'

export interface Route {
  path: string
  parts: string[]
}

function readRoute(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '')
  const path = raw || 'home'
  return { path, parts: path.split('/').filter(Boolean) }
}

export function navigate(path: string): void {
  const next = `#/${path.replace(/^\/+/, '')}`
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    window.location.hash = next
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(readRoute)

  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute())
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}

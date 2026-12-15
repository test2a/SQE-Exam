import { useEffect, useState } from 'react'

export interface Route {
  path: string
  parts: string[]
  /** The query string of the hash, without the leading "?", or empty when there is none. */
  query: string
}

function readRoute(): Route {
  // A deep link such as #/simulators/income-tax?scene=b carries its settings in the hash. The query
  // has to be split off before the path is matched, or the tab name becomes "income-tax?scene=b"
  // and the route silently falls through to the default screen.
  const rawHash = window.location.hash.replace(/^#\/?/, '')
  const queryStart = rawHash.indexOf('?')
  const query = queryStart === -1 ? '' : rawHash.slice(queryStart + 1)
  const rawPath = queryStart === -1 ? rawHash : rawHash.slice(0, queryStart)
  const path = rawPath.replace(/\/+$/, '') || 'home'
  return { path, parts: path.split('/').filter(Boolean), query }
}

/** One value from a hash query string, or null when it is absent. */
export function queryParam(query: string, name: string): string | null {
  if (!query) return null
  const found = new URLSearchParams(query).get(name)
  return found === null || found === '' ? null : found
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

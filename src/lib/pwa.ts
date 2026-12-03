import { registerSW } from 'virtual:pwa-register'
import { useSyncExternalStore } from 'react'

export interface PwaState {
  needRefresh: boolean
  offlineReady: boolean
  checking: boolean
  message: string | null
}

let state: PwaState = {
  needRefresh: false,
  offlineReady: false,
  checking: false,
  message: null,
}

const listeners = new Set<() => void>()
let updateSW: ((reload?: boolean) => Promise<void>) | null = null
let registration: ServiceWorkerRegistration | undefined
let started = false

function set(patch: Partial<PwaState>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export function initPwa(): void {
  if (started || typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  started = true
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      set({ needRefresh: true, message: null })
    },
    onOfflineReady() {
      set({ offlineReady: true })
    },
    onRegisteredSW(_swUrl, swRegistration) {
      registration = swRegistration
    },
    onRegisterError() {
      set({ message: 'Offline cache could not be installed in this browser.' })
    },
  })
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPwaState(): PwaState {
  return state
}

export function usePwaState(): PwaState {
  return useSyncExternalStore(subscribePwa, getPwaState, getPwaState)
}

export async function applyUpdate(): Promise<void> {
  await updateSW?.(true)
}

export async function checkForUpdates(): Promise<void> {
  set({ checking: true, message: null })
  try {
    const reg = registration ?? (await navigator.serviceWorker.getRegistration())
    if (!reg) {
      set({ message: 'The offline cache is still starting. Try again in a moment.' })
      return
    }
    await reg.update()
    set({ message: 'Checked for a new version.' })
  } catch {
    set({ message: 'Could not check for updates while offline.' })
  } finally {
    window.setTimeout(() => set({ checking: false }), 700)
    window.setTimeout(() => set({ message: null }), 6000)
  }
}

export function dismissUpdate(): void {
  set({ needRefresh: false })
}

export function dismissOfflineReady(): void {
  set({ offlineReady: false })
}

import { useSyncExternalStore } from 'react'

/** Tiny hash router: "#/" is home, "#/tool/<id>" is a tool. Hash routes work on any static host. */
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const read = () => window.location.hash.replace(/^#/, '') || '/'

export function useRoute(): string {
  return useSyncExternalStore(subscribe, read)
}

export function navigate(path: string) {
  window.location.hash = path
}

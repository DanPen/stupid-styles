import { clearCache } from '@chenglou/pretext'
import type { TypeSystem } from './system'

type FontStore = {
  subscribe: (listener: () => void) => () => void
  isReady: () => boolean
}

const stores = new WeakMap<TypeSystem<string, string>, FontStore>()

/**
 * Tracks whether a system's fonts have loaded. Pretext measures with canvas,
 * so nothing may be measured before they have.
 */
export function fontStore(system: TypeSystem<string, string>): FontStore {
  let store = stores.get(system)
  if (store) return store

  let ready = false
  let loading: Promise<void> | undefined
  const listeners = new Set<() => void>()
  store = {
    isReady: () => ready,
    subscribe(listener) {
      listeners.add(listener)
      loading ??= Promise.all(system.fonts.map((font) => document.fonts.load(font))).then(() => {
        // Drop anything measured against a fallback font.
        clearCache()
        ready = true
        for (const notify of listeners) notify()
      })
      return () => listeners.delete(listener)
    },
  }
  stores.set(system, store)
  return store
}

import { useMemo, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { TypeContext } from './context'
import { fontStore } from './fonts'
import type { AnySystem } from './measure'

/** Puts a type system in scope: its stylesheet, and its fonts' loading state. */
export function TypeProvider({ system, children }: { system: AnySystem; children: ReactNode }) {
  const store = fontStore(system)
  const ready = useSyncExternalStore(store.subscribe, store.isReady)
  const value = useMemo(() => ({ system, ready }), [system, ready])
  return (
    <TypeContext value={value}>
      {/* React hoists this into <head> and keeps a single copy. */}
      <style href={`type-${system.prefix}`} precedence="type">
        {system.css}
      </style>
      {children}
    </TypeContext>
  )
}

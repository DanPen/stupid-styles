import { createContext, use, useEffect, useState, useSyncExternalStore } from 'react'
import { blockHeight, layoutText } from './layout'
import type { LayoutOptions } from './layout'
import type { VariantName } from './register'
import type { AnySystem } from './measure'

export const TypeContext = createContext<{ system: AnySystem; ready: boolean } | null>(null)

/**
 * The width available to content, in px. Layout components pass it down by
 * arithmetic, so text can be broken into lines without reading the DOM.
 */
export const WidthContext = createContext<number | undefined>(undefined)

/** The type system in scope, and whether its fonts are loaded and text can be measured. */
export function useType() {
  const context = use(TypeContext)
  if (!context) throw new Error('useType must be used inside a <TypeProvider>.')
  const { system, ready } = context
  return {
    system,
    ready,
    /** Lines and exact height of `text` at `width`, before it renders. Only valid once `ready`. */
    measure: (variant: VariantName, text: string, width: number, options?: LayoutOptions) =>
      layoutText(system.styles[variant], text, width, options),
    /** Height of a block of `lineCount` lines in a style. */
    blockHeight: (variant: VariantName, lineCount: number) => blockHeight(system.styles[variant], lineCount),
  }
}

/** The width available here, or undefined outside a `<Frame>` or inside a `<Split>`. */
export function useWidth() {
  return use(WidthContext)
}

/** Grid overlay state: on with `?grid` in the URL, toggled with the G key. */
export function useGridToggle() {
  const [shown, setShown] = useState(() => new URLSearchParams(window.location.search).has('grid'))
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'g' || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      setShown((current) => !current)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  return [shown, setShown] as const
}

const subscribeToResize = (notify: () => void) => {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}

/**
 * The window's size, for a `<Frame>` that fills the screen:
 * `<Frame width={useViewport().width}>`. This is the one number the layout
 * takes from the browser; everything inside the frame follows by arithmetic.
 */
export function useViewport() {
  const width = useSyncExternalStore(subscribeToResize, () => document.documentElement.clientWidth)
  const height = useSyncExternalStore(subscribeToResize, () => window.innerHeight)
  return { width, height }
}

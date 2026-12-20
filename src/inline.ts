import { Children, createElement, isValidElement } from 'react'
import type { ReactNode } from 'react'
import type { Run } from './layout'

const BOLD = new Set(['b', 'strong'])
const ITALIC = new Set(['i', 'em', 'cite'])
/** Tags that mark text without changing its width. */
const NEUTRAL = new Set(['a', 'span', 'mark', 'u', 's', 'abbr', 'time'])

export type InlineRun = Run & {
  /** Wraps a piece of this run's text in the elements it came from. */
  wrap: (node: ReactNode, key: number) => ReactNode
}

/**
 * Flattens the children of a text block into runs: strings, numbers, and the
 * inline tags whose effect on width is known. Anything else would be drawn at
 * a width nobody measured, so it is rejected.
 */
export function toRuns(children: ReactNode): InlineRun[] {
  const runs: InlineRun[] = []
  const walk = (node: ReactNode, bold: boolean, italic: boolean, wrap: InlineRun['wrap']) => {
    Children.forEach(node, (child) => {
      if (child === null || child === undefined || typeof child === 'boolean') return
      if (typeof child === 'string' || typeof child === 'number') {
        const text = String(child)
        const previous = runs[runs.length - 1]
        // Neighbouring strings, as JSX produces around `{values}`, are one run.
        if (previous && previous.wrap === wrap) previous.text += text
        else runs.push({ text, bold, italic, wrap })
        return
      }
      if (isValidElement<{ children?: ReactNode }>(child) && typeof child.type === 'string') {
        const { type, props } = child
        if (BOLD.has(type) || ITALIC.has(type) || NEUTRAL.has(type)) {
          const { children: inner, ...rest } = props
          walk(inner, bold || BOLD.has(type), italic || ITALIC.has(type), (node, key) =>
            wrap(createElement(type, { ...rest, key }, node), key),
          )
          return
        }
        throw new Error(`[type] <${type}> can't go inside text. Use b, strong, i, em, a, span, mark, u, s, abbr or time.`)
      }
      throw new Error('[type] Text can only hold strings and simple inline tags, not components.')
    })
  }
  walk(children, false, false, (node) => node)
  return runs
}

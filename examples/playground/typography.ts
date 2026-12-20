import { precomputeValues, createStyleString } from '@capsizecss/core'
import interMetrics from '@capsizecss/metrics/inter'
import { layoutWithLines, prepareWithSegments } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'

export const FONT_FAMILY = 'Inter Variable'

export type TextStyle = {
  /** Height of a capital letter, in px. Capsize derives the font size from it. */
  capHeight: number
  /** Distance between baselines, in px. */
  leading: number
}

export const TRIMMED_CLASS = 'trimmed'

/**
 * Capsize: CSS that trims the space above cap height and below the baseline.
 * The trim lives on ::before/::after, so it has to be a stylesheet rule, not an inline style.
 */
export function capsize({ capHeight, leading }: TextStyle) {
  const options = { capHeight, leading, fontMetrics: interMetrics }
  const computed = precomputeValues(options)
  return {
    css: createStyleString(TRIMMED_CLASS, options),
    fontSize: parseFloat(computed.fontSize),
    lineHeight: parseFloat(computed.lineHeight),
  }
}

/** Pretext: measure the text once; laying it out at any width is then pure arithmetic. */
export function prepareText(text: string, fontSize: number): PreparedTextWithSegments {
  return prepareWithSegments(text, `${fontSize}px "${FONT_FAMILY}"`)
}

/**
 * Lines from pretext, block height from capsize: a trimmed block is one cap
 * height tall plus one leading for every line after the first.
 */
export function layoutTrimmed(
  prepared: PreparedTextWithSegments,
  width: number,
  { capHeight, leading }: TextStyle,
) {
  const { lines } = layoutWithLines(prepared, width, leading)
  const height = lines.length === 0 ? 0 : capHeight + (lines.length - 1) * leading
  return { lines, height }
}

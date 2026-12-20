import { prepareWithSegments } from '@chenglou/pretext'
import {
  materializeRichInlineLineRange,
  measureRichInlineStats,
  prepareRichInline,
  walkRichInlineLineRanges,
} from '@chenglou/pretext/rich-inline'
import { optimalLines } from './optimal'
import type { ResolvedStyle } from './system'

/** A stretch of text in one face. Bold and italic change how wide the words are, so they are measured apart. */
export type Run = { text: string; bold?: boolean; italic?: boolean }

export type LayoutOptions = {
  /** Cut the text after this many lines, ending in an ellipsis. */
  maxLines?: number
  /** Break into lines of even length instead of filling each line. */
  balance?: boolean
  /** Stretch every line but the last to the full width, choosing breaks for the whole paragraph at once. */
  justify?: boolean
}

export type Fragment = {
  /** Index of the run this piece of text belongs to. */
  run: number
  text: string
  /** Width of the space between this fragment and the one before it, in px. */
  gapBefore: number
}

export type Line = {
  fragments: Fragment[]
  /** Width with every space at its natural width. */
  width: number
  /** Number of spaces, which is what justification stretches. */
  gaps: number
  /** Extra width to add to each space so the line fills the measure. Zero unless justified. */
  stretch: number
}

export type TextLayout = {
  lines: Line[]
  /** Height of the trimmed block, in px. */
  height: number
  truncated: boolean
}

/** Height of a trimmed block: one cap height, plus one leading per extra line. */
export function blockHeight(style: ResolvedStyle, lineCount: number) {
  return lineCount === 0 ? 0 : style.capHeight + (lineCount - 1) * style.leading
}

const countSpaces = (text: string) => text.split(' ').length - 1

/** A last line is a runt when it is under this share of the measure. */
export const RUNT = 0.25

/** Whether a block ends on a stranded word or two: what is loosely called a widow or an orphan. */
function isRunt(lines: Line[], width: number) {
  return lines.length > 1 && Number.isFinite(width) && lines[lines.length - 1].width < width * RUNT
}

function fontOf(style: ResolvedStyle, run: Run) {
  if (run.bold && run.italic) return style.fonts.boldItalic
  if (run.bold) return style.fonts.bold
  if (run.italic) return style.fonts.italic
  return style.font
}

/**
 * Pretext: where text breaks at `width`, and how tall the block will be,
 * without touching the DOM. The fonts must be loaded before this is called.
 */
export function layoutRuns(
  style: ResolvedStyle,
  runs: Run[],
  width: number,
  options: LayoutOptions = {},
  /** Adds soft hyphens where words may be split. Used for justified text. */
  hyphenate: (text: string) => string = (text) => text,
): TextLayout {
  const letterSpacing = style.letterSpacing || undefined
  const shown = (text: string) => (style.uppercase ? text.toUpperCase() : text)
  const item = (run: Run, text: string) => ({ text, font: fontOf(style, run), letterSpacing })
  const finish = (lines: Line[], truncated: boolean): TextLayout => ({
    lines,
    height: blockHeight(style, lines.length),
    truncated,
  })

  // Justified plain text gets paragraph-wide optimal breaks.
  if (options.justify && runs.length === 1) {
    const font = fontOf(style, runs[0])
    const prepared = prepareWithSegments(hyphenate(shown(runs[0].text)), font, letterSpacing ? { letterSpacing } : undefined)
    const optimal = optimalLines(prepared, font, width)
    if (optimal && (options.maxLines === undefined || optimal.length <= options.maxLines)) {
      return finish(
        optimal.map((line) => ({
          fragments: [{ run: 0, text: line.text, gapBefore: 0 }],
          width: line.width,
          gaps: line.gaps,
          stretch: line.last || line.gaps === 0 ? 0 : (width - line.width) / line.gaps,
        })),
        false,
      )
    }
  }

  const prepared = prepareRichInline(runs.map((run) => item(run, shown(run.text))))
  const linesAt = (measure: number) => {
    const lines: Line[] = []
    walkRichInlineLineRanges(prepared, measure, (range) => {
      const { fragments, width: lineWidth } = materializeRichInlineLineRange(prepared, range)
      const pieces = fragments.map((fragment, i) => ({
        run: fragment.itemIndex,
        // A line broken at a space keeps that space; it hangs past the edge, so drop it.
        text: i === fragments.length - 1 ? fragment.text.trimEnd() : fragment.text,
        gapBefore: fragment.gapBefore,
      }))
      const gaps = pieces.reduce((sum, piece) => sum + countSpaces(piece.text) + (piece.gapBefore > 0 ? 1 : 0), 0)
      lines.push({ fragments: pieces, width: lineWidth, gaps, stretch: 0 })
    })
    return lines
  }

  let lines = linesAt(width)
  let truncated = false

  if (options.maxLines !== undefined && lines.length > options.maxLines) {
    // Drop words from the last kept line until it fits with an ellipsis.
    lines = lines.slice(0, options.maxLines)
    const lastLine = lines[lines.length - 1]
    const pieces = lastLine.fragments.map((piece) => ({ ...piece }))
    const measure = () =>
      measureRichInlineStats(
        prepareRichInline(pieces.map((piece) => item(runs[piece.run], (piece.gapBefore > 0 ? ' ' : '') + piece.text))),
        Infinity,
      ).maxLineWidth
    const end = () => pieces[pieces.length - 1]
    const addEllipsis = () => (end().text = `${end().text.replace(/[\s.,;:!?…]+$/, '')}…`)
    addEllipsis()
    while (measure() > width) {
      const words = end().text.slice(0, -1).trimEnd().split(' ')
      words.pop()
      if (words.length === 0 && pieces.length > 1) pieces.pop()
      else if (words.length === 0) break
      else end().text = words.join(' ')
      addEllipsis()
    }
    lines[lines.length - 1] = { ...lastLine, fragments: pieces, width: measure() }
    truncated = true
  } else if (options.balance && lines.length > 1) {
    // The narrowest width that doesn't add a line gives lines of even length.
    let low = 0
    let high = width
    while (high - low > 1) {
      const mid = (low + high) / 2
      if (measureRichInlineStats(prepared, mid).lineCount === lines.length) high = mid
      else low = mid
    }
    lines = linesAt(high)
  } else if (isRunt(lines, width)) {
    // A last line of a word or two looks stranded. Narrowing the measure to just under the widest
    // line pushes a word down from it, and so on down the block, until the last line has company.
    // The block must not gain a line for it, so its height is the same either way.
    let attempt = lines
    for (let i = 0; i < 16 && isRunt(attempt, width); i++) {
      const next = linesAt(Math.max(...attempt.map((line) => line.width)) - 0.01)
      if (next.length !== lines.length) break
      attempt = next
    }
    if (!isRunt(attempt, width)) lines = attempt
  }

  if (options.justify) {
    lines.forEach((line, i) => {
      const last = i === lines.length - 1 && !truncated
      line.stretch = last || line.gaps === 0 ? 0 : (width - line.width) / line.gaps
    })
  }
  return finish(lines, truncated)
}

/** `layoutRuns` for a plain string. */
export function layoutText(style: ResolvedStyle, text: string, width: number, options?: LayoutOptions) {
  return layoutRuns(style, [{ text }], width, options)
}

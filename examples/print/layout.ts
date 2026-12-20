import { getCapHeight } from '@capsizecss/core'
import metrics from '@capsizecss/metrics/eBGaramond'
import {
  layoutNextLine,
  layoutWithLines,
  measureNaturalWidth,
  prepare,
  prepareWithSegments,
} from '@chenglou/pretext'
import type { LayoutCursor, PreparedTextWithSegments } from '@chenglou/pretext'
import { defineStyles, optimalLines } from '../../src'
import type { OptimalLine } from '../../src'
import hyphen from 'hyphen/en'
import { essay } from './essay'

export const FAMILY = 'EB Garamond Variable'

// A4 at 96 CSS px per inch. Every vertical position is a multiple of GRID.
const PX_PER_MM = 96 / 25.4
export const PAGE_W = 210 * PX_PER_MM
export const GRID = 20
const MARGIN = 78
const GUTTER = 24
const TEXT_W = PAGE_W - MARGIN * 2
const COL_W = (TEXT_W - GUTTER) / 2

// Baseline rows: row n has its baseline at n * GRID from the top of the page.
const HEAD_ROW = 4
const TITLE_ROW = 8
const TOP_ROW = 7
const BOTTOM_ROW = 50
const FOLIO_ROW = 53

/** Column and margin guides for the grid overlay. */
export const guides = {
  columns: [MARGIN, MARGIN + COL_W + GUTTER].map((x) => ({ x, width: COL_W })),
  top: (TOP_ROW - 1) * GRID,
  bottom: BOTTOM_ROW * GRID,
}

const DECK_W = 430
const INDENT = 15
const DROP_LINES = 3
const DROP_GAP = 5

const bodyCapHeight = getCapHeight({ fontSize: 15, fontMetrics: metrics })
const dropCapHeight = GRID * (DROP_LINES - 1) + bodyCapHeight

/**
 * Trimmed text styles: each box runs from the top of the capitals to the
 * baseline, so a box placed at `baseline - capHeight` puts the baseline
 * exactly where we ask.
 */
const system = defineStyles({
  prefix: 't',
  fontFamily: FAMILY,
  fallback: 'Georgia, serif',
  fontMetrics: metrics,
  grid: GRID,
  // Leading in grid rows.
  styles: {
    body: { fontSize: 15, leading: 1 },
    // Capitals two grid rows tall: they rest on one grid line and reach another.
    title: { capHeight: 2, leading: 3 },
    // Stands on the third baseline and reaches the cap height of the first line.
    drop: { fontSize: (dropCapHeight * metrics.unitsPerEm) / metrics.capHeight, leading: DROP_LINES },
    deck: { fontSize: 17, leading: 1, italic: true },
    small: { fontSize: 11, leading: 1 },
    note: { fontSize: 13, leading: 1, italic: true },
  },
})

export const { styles, fonts } = system
export const stylesheet = system.css

export type Box = {
  style: keyof typeof styles
  text: string
  x: number
  baseline: number
  /** Set for centred boxes; left-aligned boxes are as wide as their text. */
  width?: number
  /** Extra space per word gap that stretches a justified line to the measure. */
  wordSpacing?: number
  variant?: 'caps' | 'accent-caps'
}

const SOFT_HYPHEN = '\u00AD'

/** Soft hyphens at the pattern break points, minus any that would strand fewer than three letters. */
function hyphenate(text: string) {
  return hyphen
    .hyphenateSync(text, { minWordLength: 6 })
    .split(' ')
    .map((word) => {
      const parts = word.split(SOFT_HYPHEN)
      const letters = (part: string) => part.replace(/[^\p{L}]/gu, '').length
      let out = parts[0]
      for (let i = 1; i < parts.length; i++) {
        const before = letters(parts.slice(0, i).join(''))
        const after = letters(parts.slice(i).join(''))
        out += (before >= 3 && after >= 3 ? SOFT_HYPHEN : '') + parts[i]
      }
      return out
    })
    .join(' ')
}

type Item =
  | { kind: 'para'; lines: OptimalLine[]; indent: boolean; dropCap?: { char: string; width: number } }
  | { kind: 'subhead'; text: string }
  | { kind: 'note'; prepared: PreparedTextWithSegments }

export type PreparedEssay = { items: Item[]; deck: PreparedTextWithSegments }

/**
 * Pretext: measure every word once. Fonts must be loaded before this runs.
 * Soft hyphens from the hyphenation patterns give the line breaker places to split words.
 */
export function prepareEssay(): PreparedEssay {
  const items: Item[] = essay.blocks.map((block, i): Item => {
    if (block.kind === 'subhead') return block
    const first = i === 0
    const text = hyphenate(first ? block.text.slice(1).trimStart() : block.text)
    // No indent after a heading: the heading already marks the break.
    const indent = !first && essay.blocks[i - 1].kind === 'para'
    const dropCap = first
      ? { char: block.text[0], width: measureNaturalWidth(prepare(block.text[0], styles.drop.font)) + DROP_GAP }
      : undefined
    const prepared = prepareWithSegments(text, styles.body.font)
    // The first lines are shorter: they run beside the drop cap, or open with an indent.
    const leading = dropCap ? Array<number>(DROP_LINES).fill(COL_W - dropCap.width) : indent ? [COL_W - INDENT] : []
    return { kind: 'para', lines: paragraphLines(prepared, leading), indent, dropCap }
  })
  items.push({ kind: 'note', prepared: prepareWithSegments(essay.colophon, styles.note.font) })
  return { items, deck: prepareWithSegments(essay.deck, styles.deck.font) }
}

/**
 * Breaks for the whole paragraph at once, so no line is left with wide holes
 * for the sake of the one before it. If no set of breaks fits, fill line by line.
 */
function paragraphLines(prepared: PreparedTextWithSegments, leading: number[]): OptimalLine[] {
  const optimal = optimalLines(prepared, styles.body.font, COL_W, leading)
  if (optimal) return optimal
  const lines: OptimalLine[] = []
  let cursor: LayoutCursor | undefined
  for (;;) {
    const next = layoutNextLine(prepared, leading[lines.length] ?? COL_W, cursor)
    if (!next) break
    const text = next.text.trimEnd()
    lines.push({ text, width: next.width, gaps: text.split(' ').length - 1, last: false })
    cursor = next.end
  }
  if (lines.length > 0) lines[lines.length - 1].last = true
  return lines
}

type Frame = { x: number; row: number; rows: number }
type FlowState = { item: number; line: number }

function columns(firstRow: number, rows: number): Frame[] {
  return [MARGIN, MARGIN + COL_W + GUTTER].map((x) => ({ x, row: firstRow, rows }))
}

/** Pours items into frames from `start`, one grid row per line, until the frames or the items run out. */
function fill(items: Item[], start: FlowState, frames: Frame[]) {
  const boxes: Box[] = []
  let { item, line } = start
  let overflow = false

  for (const frame of frames) {
    let row = 0
    while (row < frame.rows && item < items.length) {
      const current = items[item]
      const remaining = frame.rows - row
      const gap = row > 0 ? 1 : 0

      if (current.kind === 'subhead') {
        // Keep a heading with at least two lines of what follows.
        if (remaining < gap + 3) {
          if (row > 0) break
          overflow = true
        }
        row += gap
        boxes.push({
          style: 'small',
          text: current.text,
          x: frame.x,
          width: COL_W,
          baseline: (frame.row + row) * GRID,
          variant: 'accent-caps',
        })
        row++
        item++
        continue
      }

      if (current.kind === 'note') {
        const { lines } = layoutWithLines(current.prepared, COL_W - 48, GRID)
        if (remaining < gap + lines.length) {
          if (row > 0) break
          overflow = true
        }
        row += gap
        for (const noteLine of lines) {
          boxes.push({ style: 'note', text: noteLine.text, x: frame.x, width: COL_W, baseline: (frame.row + row) * GRID })
          row++
        }
        item++
        continue
      }

      const { lines, dropCap, indent } = current
      // The first lines run beside the drop cap; other paragraphs open with an indent.
      const inset = (n: number) => (dropCap ? (n < DROP_LINES ? dropCap.width : 0) : indent && n === 0 ? INDENT : 0)

      if (line === 0 && dropCap) {
        if (remaining < DROP_LINES) {
          if (row > 0) break
          overflow = true
        }
        boxes.push({
          style: 'drop',
          text: dropCap.char,
          x: frame.x,
          baseline: (frame.row + row + DROP_LINES - 1) * GRID,
        })
      }

      const next = lines[line]
      if (next) {
        boxes.push({
          style: 'body',
          text: next.text,
          x: frame.x + inset(line),
          baseline: (frame.row + row) * GRID,
          // Justify every line but the last of its paragraph.
          wordSpacing: !next.last && next.gaps > 0 ? (COL_W - inset(line) - next.width) / next.gaps : undefined,
        })
        row++
      }
      if (!next || next.last) {
        item++
        line = 0
      } else {
        line++
      }
    }
  }

  return { boxes, state: { item, line } as FlowState, done: item >= items.length, overflow }
}

/** Lays the whole essay out on as many A4 pages as it needs. Pure arithmetic: no DOM reads. */
export function layoutEssay({ items, deck }: PreparedEssay) {
  const centred = { x: MARGIN, width: TEXT_W }
  const opening: Box[] = [{ style: 'title', text: essay.title, baseline: TITLE_ROW * GRID, ...centred }]

  let deckRow = TITLE_ROW + 1
  // Balance the deck: the narrowest width that doesn't add a line gives lines of even length.
  const deckLineCount = layoutWithLines(deck, DECK_W, GRID).lineCount
  let deckWidth = DECK_W
  while (deckWidth > 40 && layoutWithLines(deck, deckWidth - 4, GRID).lineCount === deckLineCount) deckWidth -= 4
  for (const deckLine of layoutWithLines(deck, deckWidth, GRID).lines) {
    deckRow++
    opening.push({ style: 'deck', text: deckLine.text, baseline: deckRow * GRID, ...centred })
  }
  const bodyRow = deckRow + 4
  const rule = { x: MARGIN, y: (bodyRow - 2) * GRID, width: TEXT_W }

  const pages: Box[][] = []
  let state: FlowState = { item: 0, line: 0 }
  let done = false
  while (!done && pages.length < 50) {
    const first = pages.length === 0
    const firstRow = first ? bodyRow : TOP_ROW
    const rows = BOTTOM_ROW - firstRow + 1
    let result = fill(items, state, columns(firstRow, rows))

    if (result.done) {
      // Last page: find the shortest pair of columns that still holds the rest,
      // so the text ends level instead of leaving one column short.
      for (let r = 1; r < rows; r++) {
        const balanced = fill(items, state, columns(firstRow, r))
        if (balanced.done && !balanced.overflow) {
          result = balanced
          break
        }
      }
    }

    const furniture: Box[] = [
      { style: 'small', text: essay.series, baseline: HEAD_ROW * GRID, variant: 'caps', ...centred },
      { style: 'small', text: String(pages.length + 1), baseline: FOLIO_ROW * GRID, ...centred },
    ]
    pages.push([...furniture, ...(first ? opening : []), ...result.boxes])
    state = result.state
    done = result.done
  }

  const lineCount = pages.flat().filter((box) => box.style === 'body').length
  return { pages, rule, lineCount }
}

/** Layout plus how long it took, for the toolbar. */
export function timedLayoutEssay(prepared: PreparedEssay) {
  const start = performance.now()
  const layout = layoutEssay(prepared)
  return { ...layout, ms: performance.now() - start }
}

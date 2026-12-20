import { measureNaturalWidth, prepare } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'

/**
 * Optimal line breaking for justified text, after Knuth and Plass and the
 * justification demo in Pretext's repository.
 *
 * A greedy breaker fills each line and moves on, so one awkward word can leave
 * a line with huge gaps. This looks at the paragraph as a whole and picks the
 * set of breaks whose word spaces are, overall, closest to their natural width.
 */

const SOFT_HYPHEN = '\u00AD'
// TeX's glue: a space gives up a third of its width at most, and takes on half again
// before it starts to read as a hole. Words pressed together are worse than words apart,
// so shrinking is a hard limit and stretching only a growing cost.
const SHRINK = 1 / 3
const STRETCH = 1 / 2
const MIN_SPACE = 1 - SHRINK
const HYPHEN_PENALTY = 50
/** A last line under this share of the measure is a runt, and costs as much as a line with holes in it. */
const RUNT = 0.25
const RUNT_PENALTY = 20000

export type OptimalLine = {
  text: string
  /** Width with every space at its natural width. */
  width: number
  /** Number of spaces that can stretch or shrink. */
  gaps: number
  /** The last line of the paragraph, which is set ragged. */
  last: boolean
}

type Candidate = { segment: number; kind: 'start' | 'space' | 'soft-hyphen' | 'end'; words: number; spaces: number }

const isSpace = (text: string) => text.trim() === '' && text !== SOFT_HYPHEN

/**
 * Breaks `prepared` into justified lines. `width` is the measure; `leadingWidths`
 * gives different widths to the first lines, for an indent or a drop cap.
 * Returns null when no set of breaks fits, e.g. a word wider than the measure.
 */
export function optimalLines(
  prepared: PreparedTextWithSegments,
  font: string,
  width: number,
  leadingWidths: number[] = [],
): OptimalLine[] | null {
  const { segments, widths } = prepared
  if (segments.length === 0) return []
  const spaceWidth = measureNaturalWidth(prepare('n n', font)) - measureNaturalWidth(prepare('nn', font))
  const hyphenWidth = measureNaturalWidth(prepare('-', font))

  // Every place a line may end, with running totals so any line's content is a subtraction.
  const candidates: Candidate[] = [{ segment: 0, kind: 'start', words: 0, spaces: 0 }]
  let words = 0
  let spaces = 0
  for (let i = 0; i < segments.length; i++) {
    const text = segments[i]
    if (text === SOFT_HYPHEN) {
      if (i + 1 < segments.length) candidates.push({ segment: i + 1, kind: 'soft-hyphen', words, spaces })
    } else if (isSpace(text)) {
      spaces++
      if (i + 1 < segments.length) candidates.push({ segment: i + 1, kind: 'space', words, spaces })
    } else {
      words += widths[i]
    }
  }
  candidates.push({ segment: segments.length, kind: 'end', words, spaces })

  const stats = (from: number, to: number) => {
    const a = candidates[from]
    const b = candidates[to]
    const hyphen = b.kind === 'soft-hyphen'
    return {
      words: b.words - a.words + (hyphen ? hyphenWidth : 0),
      gaps: b.spaces - a.spaces - (b.kind === 'space' ? 1 : 0),
      hyphen,
    }
  }

  const badness = (line: ReturnType<typeof stats>, measure: number, last: boolean) => {
    const natural = line.words + line.gaps * spaceWidth
    // The last line is set ragged, so it costs nothing, unless it would be a stranded word or two.
    if (last) return natural > measure ? Infinity : natural < measure * RUNT ? RUNT_PENALTY : 0
    if (line.gaps === 0) {
      // A single word can't be stretched: it must fit, and pays for the hole it leaves.
      const slack = measure - natural
      return slack < 0 ? Infinity : slack * slack * 10
    }
    const space = (measure - line.words) / line.gaps
    if (space < spaceWidth * MIN_SPACE) return Infinity
    // How much of its give the space has used: 1 is the limit when shrinking, and where holes begin when stretching.
    const ratio = space < spaceWidth ? (spaceWidth - space) / (spaceWidth * SHRINK) : (space - spaceWidth) / (spaceWidth * STRETCH)
    const holes = space > spaceWidth && ratio > 1 ? 5000 + (ratio - 1) ** 2 * 10000 : 0
    return ratio ** 3 * 100 + holes + (line.hyphen ? HYPHEN_PENALTY : 0)
  }

  // State: (break, class of the line ending there). A line's class is its index, capped at the
  // number of leading widths: lines after the leading ones share a width, so they share a class.
  const leading = leadingWidths.length
  const classes = leading + 1
  const measureOf = (lineClass: number) => leadingWidths[lineClass] ?? width
  const count = candidates.length
  const cost = Array.from({ length: count }, () => new Array<number>(classes).fill(Infinity))
  /** For each state, where its line started and the class of the line before it (-1 for the first line). */
  const back = Array.from({ length: count }, () => new Array<[number, number] | null>(classes).fill(null))

  for (let to = 1; to < count; to++) {
    const last = candidates[to].kind === 'end'
    for (let lineClass = 0; lineClass < classes; lineClass++) {
      const measure = measureOf(lineClass)
      const previousClasses = lineClass === 0 ? [] : lineClass < leading ? [lineClass - 1] : [lineClass - 1, lineClass]
      if (leading === 0) previousClasses.push(0)
      for (let from = to - 1; from >= 0; from--) {
        const line = stats(from, to)
        // Longer lines only add content, so stop once even squeezed spaces can't fit.
        if (line.words + line.gaps * spaceWidth * (last ? 1 : MIN_SPACE) > measure) break
        const lineCost = badness(line, measure, last)
        if (lineCost === Infinity) continue
        if (from === 0) {
          // Only the first line starts at the start.
          if (lineClass === 0 && lineCost < cost[to][0]) {
            cost[to][0] = lineCost
            back[to][0] = [0, -1]
          }
          continue
        }
        for (const previous of previousClasses) {
          const total = cost[from][previous] + lineCost
          if (total < cost[to][lineClass]) {
            cost[to][lineClass] = total
            back[to][lineClass] = [from, previous]
          }
        }
      }
    }
  }

  let lineClass = cost[count - 1].indexOf(Math.min(...cost[count - 1]))
  if (cost[count - 1][lineClass] === Infinity) return null

  const breaks: [number, number][] = []
  for (let at = count - 1; at > 0; ) {
    const [from, previous]: [number, number] = back[at][lineClass]!
    breaks.push([from, at])
    at = from
    lineClass = previous
  }
  breaks.reverse()

  return breaks.map(([from, to]) => {
    const line = stats(from, to)
    let text = ''
    for (let i = candidates[from].segment; i < candidates[to].segment; i++) {
      if (segments[i] !== SOFT_HYPHEN) text += isSpace(segments[i]) ? ' ' : segments[i]
    }
    return {
      text: text.trimEnd() + (line.hyphen ? '-' : ''),
      width: line.words + line.gaps * spaceWidth,
      gaps: line.gaps,
      last: candidates[to].kind === 'end',
    }
  })
}

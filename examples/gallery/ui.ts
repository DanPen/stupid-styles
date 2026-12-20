import interMetrics from '@capsizecss/metrics/inter'
import hyphen from 'hyphen/en'
import { defineStyles } from '../../src'

/**
 * The gallery's style sheet: a reading page on a 4pt grid.
 *
 * The hierarchy is made here, by size and by space. A rule divides two
 * sections, so it sits midway between them: the space above it (`sectionGap`)
 * equals the space below it (the title's `spaceBefore`). A heading then sits
 * much closer to what it introduces, and paragraphs closer still.
 */
export const page = defineStyles({
  prefix: 'g',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  styles: {
    largeTitle: { capHeight: 8, leading: 11, weight: 750, letterSpacing: -0.8 },
    title: { capHeight: 4, leading: 7, weight: 700, letterSpacing: -0.2, spaceBefore: 10 },
    body: { capHeight: 3, leading: 6, weight: 400, spaceBefore: 5 },
    label: { capHeight: 3, leading: 6, weight: 600, spaceBefore: 5 },
    caption: { capHeight: 2, leading: 4, weight: 500, spaceBefore: 3 },
  },
  layout: { top: 14, margin: 6, sectionGap: 10, inset: 5, gap: 5, indent: 5, inlineGap: 2, rowPadding: 3, columns: 6, gutter: 4 },
  controls: {
    button: { height: 11, text: 'label', paddingX: 6 },
    tag: { height: 7, text: 'label', paddingX: 3 },
  },
  // A strong label, the typed text, and quiet help: three levels, so a form reads at a glance.
  fields: { text: { height: 11, text: 'body', label: 'label', help: 'caption', labelGap: 3, paddingX: 3 } },
  elements: { h1: 'largeTitle', h2: 'title', p: 'body', li: 'body', small: 'caption' },
  hyphenate: (text) => hyphen.hyphenateSync(text, { minWordLength: 6 }),
})

/** The widest the page gets, in px. */
export const maxWidth = 560

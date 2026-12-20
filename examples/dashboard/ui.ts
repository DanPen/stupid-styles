import interMetrics from '@capsizecss/metrics/inter'
import { defineStyles } from '../../src'

/** A dense dashboard on a 4pt grid. Columns narrower than 180px stack. */
export const dashboard = defineStyles({
  prefix: 'd',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  styles: {
    heading: { capHeight: 5, leading: 8, weight: 700, letterSpacing: -0.4 },
    metric: { capHeight: 6, leading: 9, weight: 700, letterSpacing: -0.6, spaceBefore: 4 },
    title: { capHeight: 3, leading: 6, weight: 650 },
    body: { capHeight: 3, leading: 6, weight: 400, spaceBefore: 3 },
    overline: { capHeight: 2, leading: 4, weight: 650, letterSpacing: 0.6, uppercase: true },
    caption: { capHeight: 2, leading: 4, weight: 500, spaceBefore: 3 },
  },
  layout: { top: 8, margin: 8, sectionGap: 8, inset: 5, gap: 5, indent: 5, inlineGap: 3, rowPadding: 3, columns: 12, gutter: 5, minColumn: 45 },
  elements: { h1: 'heading', h2: 'title', p: 'body', li: 'body', small: 'caption' },
})

export const maxWidth = 960

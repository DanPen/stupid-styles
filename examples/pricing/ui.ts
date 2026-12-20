import interMetrics from '@capsizecss/metrics/inter'
import { defineStyles } from '../../src'

/** A marketing page: big type, generous space. Plans narrower than 220px stack. */
export const pricing = defineStyles({
  prefix: 'p',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  styles: {
    hero: { capHeight: 10, leading: 13, weight: 750, letterSpacing: -1.4 },
    lead: { capHeight: 4, leading: 8, weight: 400, spaceBefore: 7 },
    plan: { capHeight: 3, leading: 6, weight: 650 },
    price: { capHeight: 8, leading: 10, weight: 750, letterSpacing: -1, spaceBefore: 6 },
    body: { capHeight: 3, leading: 6, weight: 400, spaceBefore: 5 },
    label: { capHeight: 3, leading: 6, weight: 600 },
    caption: { capHeight: 2, leading: 4, weight: 500, spaceBefore: 4 },
  },
  layout: { top: 18, margin: 10, sectionGap: 14, inset: 6, gap: 6, indent: 5, inlineGap: 3, rowPadding: 3, columns: 12, gutter: 5, minColumn: 55 },
  controls: { choose: { height: 11, text: 'label', paddingX: 6 } },
  elements: { h1: 'hero', p: 'body', li: 'body', small: 'caption' },
})

export const maxWidth = 960

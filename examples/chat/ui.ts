import interMetrics from '@capsizecss/metrics/inter'
import { defineStyles } from '../../src'

/** A chat thread on a 4pt grid. */
export const chat = defineStyles({
  prefix: 'c',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  styles: {
    title: { capHeight: 4, leading: 7, weight: 700, letterSpacing: -0.2 },
    name: { capHeight: 3, leading: 6, weight: 650 },
    body: { capHeight: 3, leading: 6, weight: 400, spaceBefore: 3 },
    label: { capHeight: 3, leading: 6, weight: 600 },
    caption: { capHeight: 2, leading: 4, weight: 500, spaceBefore: 3 },
  },
  layout: { top: 6, margin: 5, sectionGap: 5, inset: 4, gap: 2, indent: 5, inlineGap: 2, rowPadding: 2, columns: 4, gutter: 4 },
  controls: { send: { height: 11, text: 'label', paddingX: 6 } },
  fields: { message: { height: 11, text: 'body', label: 'caption', labelGap: 2, paddingX: 3 } },
  elements: { h1: 'title', p: 'body', small: 'caption' },
})

export const maxWidth = 480
/** Height of the thread's window, in px. */
export const threadHeight = 520

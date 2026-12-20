import interMetrics from '@capsizecss/metrics/inter'
import hyphen from 'hyphen/en'
import { defineStyles } from '../../src'

/**
 * The app's style sheet, on a 4pt baseline grid. Every size in the app is
 * here, in grid steps; the components take none.
 */
export const ui = defineStyles({
  prefix: 'm',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  // Cap heights and leadings on the grid put both the capitals and the baselines on it.
  styles: {
    largeTitle: { capHeight: 6, leading: 10, weight: 700 },
    title: { capHeight: 4, leading: 7, weight: 650, spaceBefore: 3 },
    body: { capHeight: 3, leading: 6, weight: 400, spaceBefore: 4 },
    label: { capHeight: 3, leading: 6, weight: 550 },
    caption: { capHeight: 2, leading: 4, weight: 550, spaceBefore: 5 },
  },
  layout: { top: 16, margin: 4, sectionGap: 6, inset: 4, gap: 4, indent: 5, inlineGap: 2, rowPadding: 3, columns: 4, gutter: 4 },
  controls: {
    segment: { height: 9, text: 'label' },
    tab: { height: 16, text: 'caption', icon: 6, iconGap: 2 },
    // Side padding makes a control as wide as its label: a button.
    button: { height: 11, text: 'label', paddingX: 5 },
  },
  fields: {
    text: { height: 11, text: 'body', label: 'caption', labelGap: 2, paddingX: 3 },
  },
  hyphenate: (text) => hyphen.hyphenateSync(text, { minWordLength: 6 }),
  // Plain HTML inside a layout container is set in these styles.
  elements: { h1: 'largeTitle', h2: 'title', p: 'body', li: 'body', small: 'caption' },
})

// Checks `<Text variant>`, `<Control kind>` and `<Field kind>` against the names above.
declare module '../../src/register' {
  interface Register {
    system: typeof ui
  }
}

/** The device, in points. */
export const device = { width: 390, height: 844 }

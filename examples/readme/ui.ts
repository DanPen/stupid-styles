import interMetrics from '@capsizecss/metrics/inter'
import { defineStyles } from '../../src'

/** The style sheet from step 2 of the README. */
export const ui = defineStyles({
  prefix: 'ui', // class name prefix
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4, // one step = 4px

  // Text styles. capHeight, leading and spaceBefore are in steps.
  styles: {
    title: { capHeight: 4, leading: 7, weight: 650, spaceBefore: 3 },
    body: { capHeight: 3, leading: 6, spaceBefore: 4 },
    label: { capHeight: 3, leading: 6, weight: 550 },
    caption: { capHeight: 2, leading: 4, weight: 550, spaceBefore: 5 },
  },

  // Page geometry, in steps (`columns` is a count, for the grid overlay).
  layout: {
    top: 6,
    margin: 4,
    sectionGap: 6,
    inset: 4,
    gap: 4,
    indent: 5,
    inlineGap: 2,
    rowPadding: 3,
    columns: 4,
    gutter: 4,
  },

  // Optional: buttons, inputs, plain HTML tags, hyphenation.
  controls: { button: { height: 11, text: 'label', paddingX: 5 } },
  fields: { text: { height: 11, text: 'body', label: 'caption', labelGap: 2, paddingX: 3 } },
  elements: { h2: 'title', p: 'body', li: 'body', small: 'caption' },
})

// The README registers its system here for type checking. An app can register only one,
// and these examples register the mobile one (examples/mobile/ui.ts), which has these names too.

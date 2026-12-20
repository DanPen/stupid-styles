import interMetrics from '@capsizecss/metrics/inter'
import { describe, expect, it } from 'vitest'
import { blockHeight } from './layout'
import { defineStyles } from './system'

const base = {
  prefix: 't',
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4,
  layout: { top: 4, margin: 4, sectionGap: 6, inset: 4, gap: 4, indent: 5, inlineGap: 2, rowPadding: 3, columns: 4, gutter: 4 },
}
const styles = {
  title: { capHeight: 4, leading: 7, spaceBefore: 3 },
  body: { capHeight: 3, leading: 6 },
}

describe('defineStyles', () => {
  const system = defineStyles({ ...base, styles })

  it('resolves sizes to px on the grid', () => {
    expect(system.styles.title).toMatchObject({ capHeight: 16, leading: 28, spaceBefore: 12 })
    for (const value of Object.values(system.layout!)) expect(value % 1).toBe(0)
  })

  it('spaces blocks like lines of a paragraph by default', () => {
    expect(system.styles.body.spaceBefore).toBe(24 - 12)
  })

  it('makes every block a whole number of grid steps tall', () => {
    for (const style of Object.values(system.styles)) {
      for (let lines = 1; lines < 6; lines++) expect(blockHeight(style, lines) % system.grid).toBe(0)
    }
  })

  it('trims in whole layout units, so blocks do not drift', () => {
    const margins = [...system.css.matchAll(/margin-(?:top|bottom): (-?[\d.]+)px/g)].map((match) => Number(match[1]))
    expect(margins.length).toBeGreaterThan(0)
    for (const margin of margins) expect(Number.isInteger(margin * 64)).toBe(true)
  })

  it('locks every layout declaration', () => {
    const layoutRules = system.css.split('\n').filter((rule) => /\b(margin|padding|height|display)\b/.test(rule))
    for (const rule of layoutRules.filter((rule) => !rule.includes('data-type-grid') && !rule.startsWith('@media'))) {
      expect(rule).toMatch(/!important/)
    }
  })

  it('rejects sizes that are not whole grid steps', () => {
    expect(() => defineStyles({ ...base, styles: { body: { capHeight: 3, leading: 5.5 } } })).toThrow(/whole number/)
    expect(() => defineStyles({ ...base, styles, layout: { ...base.layout, inset: 2.5 } })).toThrow(/whole number/)
  })

  it('places control and field text on the grid, and rejects ones too short for it', () => {
    const withControls = defineStyles({
      ...base,
      styles,
      controls: { button: { height: 11, text: 'body', paddingX: 5 } },
      fields: { text: { height: 11, text: 'body', label: 'body', labelGap: 2, paddingX: 3 } },
    })
    // 44px tall, 12px capitals: 16px above them, which is a whole number of steps.
    expect(withControls.css).toContain('padding: 16px 20px 0 !important')
    expect(() => defineStyles({ ...base, styles, controls: { tiny: { height: 2, text: 'body' } } })).toThrow(/too short/)
  })
})

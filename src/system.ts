import { getCapHeight, precomputeValues } from '@capsizecss/core'

type FontMetrics = Parameters<typeof precomputeValues>[0]['fontMetrics']

/**
 * A text style. Every vertical size is in whole grid steps, so text can only
 * sit on the grid. Size it by `capHeight` to put the tops of the capitals on
 * the grid too, or by `fontSize` in px when the size matters more.
 */
export type StyleSpec = ({ capHeight: number } | { fontSize: number }) & {
  /** Distance between baselines. */
  leading: number
  /**
   * Space above this style when something comes before it: from that block's bottom to these capitals.
   * Defaults to the gap between two lines of the style.
   */
  spaceBefore?: number
  weight?: number
  /** Weight of `<b>` and `<strong>` inside this style. Defaults to 700. */
  boldWeight?: number
  italic?: boolean
  /** Extra space between letters, in px. */
  letterSpacing?: number
  uppercase?: boolean
}

/** Page geometry, in grid steps. Components take their spacing from here and nowhere else. */
export type LayoutSpec = {
  /** Space above the first section of a frame. */
  top: number
  /** Space at the left and right of a section. */
  margin: number
  /** Space between sections. */
  sectionGap: number
  /** Padding inside a surface. */
  inset: number
  /** Space above a block that is not text: a surface, an image, a rule, a control, a table. */
  gap: number
  /** Width of the gutter that list markers hang in. */
  indent: number
  /** Space between items on one line, and between the rows of a set of tags. */
  inlineGap: number
  /** Space above and below the text in a table row. */
  rowPadding: number
  /** Column guides for the grid overlay. */
  columns: number
  /** Space between columns, and between the guides of the overlay. */
  gutter: number
  /** The narrowest a column of `<Columns>` may get. Narrower than this, the columns stack. */
  minColumn?: number
}

/** A fixed-height pressable: a label, optionally under an icon. Sizes in grid steps. */
export type ControlSpec<Name extends string> = {
  height: number
  /** The text style of the label. */
  text: Name
  /** Icon size and the space under it, for controls that have an icon. */
  icon?: number
  iconGap?: number
  /** Side padding. With it the control is as wide as its label; without, it fills its column. */
  paddingX?: number
}

/** A labelled text input. Sizes in grid steps. */
export type FieldSpec<Name extends string> = {
  /** Height of the input box. */
  height: number
  /** The text style of what is typed. */
  text: Name
  /** The text style of the label. */
  label: Name
  /** The text style of the help text under the box. Defaults to the label's. */
  help?: Name
  /** Space between the label and the box, and between the box and the help text. */
  labelGap: number
  /** Side padding inside the box. */
  paddingX: number
}

/** Plain HTML tags a layout container accepts, and the text style each one gets. */
export type ElementMap<Name extends string> = Partial<
  Record<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'li' | 'small' | 'blockquote', Name>
>

export type TypeConfig<Name extends string, Control extends string, Field extends string> = {
  /** The family as loaded, e.g. 'Inter Variable'. Text is measured and drawn in this face only. */
  fontFamily: string
  /** Generic families to fall back to while the font loads. */
  fallback?: string
  /** The font's metrics, from `@capsizecss/metrics/<font>`. */
  fontMetrics: FontMetrics
  /** Baseline grid step, in px. */
  grid: number
  /** Class name prefix. Give each type system its own. */
  prefix: string
  styles: Record<Name, StyleSpec>
  layout?: LayoutSpec
  controls?: Record<Control, ControlSpec<NoInfer<Name>>>
  fields?: Record<Field, FieldSpec<NoInfer<Name>>>
  elements?: ElementMap<NoInfer<Name>>
  /**
   * Marks where words may be split, by adding soft hyphens (U+00AD). Used for justified text,
   * which needs them to keep its word spaces even. E.g. `hyphenateSync` from the `hyphen` package.
   */
  hyphenate?: (text: string) => string
}

export type ResolvedStyle = {
  name: string
  className: string
  capHeight: number
  fontSize: number
  leading: number
  letterSpacing: number
  uppercase: boolean
  /** Space above the style when it is not first, in px. */
  spaceBefore: number
  /** Canvas font shorthand, which is what Pretext measures with. */
  font: string
  /** The same for bold, italic and bold italic runs inside the style. */
  fonts: { bold: string; italic: string; boldItalic: string }
}

export type ResolvedControl<Name extends string> = { text: Name; height: number; paddingX: number }
export type ResolvedField<Name extends string> = { text: Name; label: Name; help: Name; height: number; labelGap: number }

export type TypeSystem<Name extends string, Control extends string = never, Field extends string = never> = {
  grid: number
  prefix: string
  styles: Record<Name, ResolvedStyle>
  /** Resolved page geometry, in px (`columns` is a count). */
  layout?: Required<Record<keyof LayoutSpec, number>>
  controls: Record<Control, ResolvedControl<Name>>
  fields: Record<Field, ResolvedField<Name>>
  elements: ElementMap<Name>
  hyphenate?: (text: string) => string
  /** Class for one line of text that was broken by Pretext. */
  lineClassName: string
  /** All the CSS the system needs. */
  css: string
  /** Every font to load before measuring. */
  fonts: string[]
}

/** Browsers lay out in 1/64px steps. A trim between steps gets truncated, and blocks drift off the grid. */
const LAYOUT_STEP = 1 / 64

const MARK = 'rgb(230 0 126)'

/** A CSS rule whose declarations can't be overridden from outside: paint is free, layout is not. */
function locked(selector: string, declarations: Record<string, string | number>) {
  const body = Object.entries(declarations)
    .map(([property, value]) => `${property}: ${value} !important;`)
    .join(' ')
  return `${selector} { ${body} }`
}

/**
 * Turns a style sheet into CSS. Every spacing decision is made here, once, in
 * whole grid steps; the components that use the result accept no sizes.
 *
 * A block of text in one of these styles is exactly
 * `capHeight + (lines - 1) * leading` tall, running from the top of the
 * capitals on its first line to the baseline of its last.
 */
export function defineStyles<Name extends string, Control extends string = never, Field extends string = never>(
  config: TypeConfig<Name, Control, Field>,
): TypeSystem<Name, Control, Field> {
  const { fontFamily, fallback = 'sans-serif', fontMetrics, grid, prefix } = config
  const rules: string[] = []
  const styles = {} as Record<Name, ResolvedStyle>
  /** Distance from the top of a line box to its baseline, per style. */
  const baselineOffset = {} as Record<Name, number>

  /** Grid steps to px. Anything but a whole step would leave the grid, so it is an error. */
  const px = (steps: number, label: string) => {
    if (!Number.isInteger(steps) || steps < 0) {
      throw new Error(`[type] ${label} must be a whole number of grid steps (1 step = ${grid}px), but is ${steps}.`)
    }
    return steps * grid
  }

  // Style classes are `prefix-name`; structural classes are `prefix--name`, so the two can't collide.
  const cls = (name: string) => `.${prefix}--${name}`
  const text = `[data-type-system="${prefix}"]`
  const later = ':not(:first-child)'

  for (const name of Object.keys(config.styles) as Name[]) {
    const spec: StyleSpec = config.styles[name]
    const { weight = 400, boldWeight = 700, italic = false, letterSpacing = 0, uppercase = false } = spec
    const leading = px(spec.leading, `${name}.leading`)

    // Capsize: the font size for a cap height, and how far above the capitals the line box starts.
    const computed = precomputeValues(
      'capHeight' in spec
        ? { capHeight: px(spec.capHeight, `${name}.capHeight`), leading, fontMetrics }
        : { fontSize: spec.fontSize, leading, fontMetrics },
    )
    const fontSize = parseFloat(computed.fontSize)
    const capHeight = 'capHeight' in spec ? spec.capHeight * grid : getCapHeight({ fontSize, fontMetrics })
    // Where the baseline falls in a line box. Browsers round a font's ascent and descent to whole
    // pixels and split the leftover leading unevenly, so this is a whole number, not the exact
    // figure the metrics give; trimming by the exact figure leaves text a fraction of a pixel off.
    const ascent = Math.round((fontMetrics.ascent / fontMetrics.unitsPerEm) * fontSize)
    const descent = Math.round((Math.abs(fontMetrics.descent) / fontMetrics.unitsPerEm) * fontSize)
    const baseline = Math.floor((leading - ascent - descent) / 2) + ascent
    const trimTop = Math.round((capHeight - baseline) / LAYOUT_STEP) * LAYOUT_STEP
    // Whatever the top doesn't trim, the bottom does, so one line is exactly `capHeight` tall.
    const trimBottom = capHeight - leading - trimTop
    // Unless the style says otherwise, blocks stack like lines of one paragraph.
    const lineGap = 'capHeight' in spec ? leading - capHeight : 0
    const spaceBefore = spec.spaceBefore === undefined ? lineGap : px(spec.spaceBefore, `${name}.spaceBefore`)
    baselineOffset[name] = capHeight - trimTop

    const face = `${fontSize}px "${fontFamily}"`
    const className = `${prefix}-${name}`
    const inStyle = cls(`in-${name}`)
    styles[name] = {
      name,
      className,
      capHeight,
      fontSize,
      leading,
      letterSpacing,
      uppercase,
      spaceBefore,
      font: `${italic ? 'italic ' : ''}${weight} ${face}`,
      fonts: {
        bold: `${italic ? 'italic ' : ''}${boldWeight} ${face}`,
        italic: `italic ${weight} ${face}`,
        boldItalic: `italic ${boldWeight} ${face}`,
      },
    }
    rules.push(
      locked(`.${className}`, {
        display: 'block',
        margin: 0,
        padding: 0,
        border: 0,
        'font-family': `"${fontFamily}", ${fallback}`,
        'font-size': `${fontSize}px`,
        'line-height': `${leading}px`,
        'font-weight': weight,
        'font-style': italic ? 'italic' : 'normal',
        'letter-spacing': `${letterSpacing}px`,
        'text-transform': uppercase ? 'uppercase' : 'none',
        '--type-cap': `${capHeight}px`,
        '--type-leading': `${leading}px`,
        '--type-baseline': `${capHeight - trimTop}px`,
      }),
      locked(`.${className}::before`, { content: '""', display: 'table', 'margin-bottom': `${trimTop}px` }),
      locked(`.${className}::after`, { content: '""', display: 'table', 'margin-top': `${trimBottom}px` }),
      locked(`.${className} :is(b, strong)`, { 'font-weight': boldWeight }),
      locked(`.${className}${later}`, { 'margin-top': `${spaceBefore}px` }),
      // Rows and lists in a style take the same space above as the style itself.
      locked(`:is(${cls('split')}, ${cls('inline')}, ${cls('list')})${inStyle}${later}`, {
        'margin-top': `${spaceBefore}px`,
      }),
      locked(`${cls('list')}${inStyle} > li${later}`, { 'margin-top': `${spaceBefore}px` }),
      // Rows of one inline block sit a leading apart, baseline to baseline.
      locked(`${cls('inline')}${inStyle}`, { 'row-gap': `${leading - capHeight}px` }),
      locked(`${cls('inline')}${inStyle} ${cls('icon')}`, { width: `${capHeight}px`, height: `${capHeight}px` }),
    )
  }

  const column = { display: 'flex', 'flex-direction': 'column' }
  const bare = { margin: 0, padding: 0, border: 0 }
  let layout: TypeSystem<Name, Control, Field>['layout']
  if (config.layout) {
    const spec = config.layout
    const top = px(spec.top, 'layout.top')
    const margin = px(spec.margin, 'layout.margin')
    const sectionGap = px(spec.sectionGap, 'layout.sectionGap')
    const inset = px(spec.inset, 'layout.inset')
    const gap = px(spec.gap, 'layout.gap')
    const indent = px(spec.indent, 'layout.indent')
    const inlineGap = px(spec.inlineGap, 'layout.inlineGap')
    const rowPadding = px(spec.rowPadding, 'layout.rowPadding')
    const gutter = px(spec.gutter, 'layout.gutter')
    const minColumn = px(spec.minColumn ?? 0, 'layout.minColumn')
    layout = { top, margin, sectionGap, inset, gap, indent, inlineGap, rowPadding, gutter, minColumn, columns: spec.columns }
    const blocks = ['surface', 'media', 'divider', 'columns', 'stack', 'control', 'field', 'table', 'virtual', 'tags'].map(cls)
    rules.push(
      locked(cls('frame'), { position: 'relative', ...column, ...bare }),
      locked(cls('body'), { flex: 1, ...column, margin: 0, padding: `${top}px 0 ${sectionGap}px` }),
      locked(cls('section'), { ...column, margin: 0, padding: `0 ${margin}px` }),
      locked(`${cls('section')}${later}`, { 'margin-top': `${sectionGap}px` }),
      locked(cls('surface'), { ...column, margin: 0, padding: `${inset}px`, border: 0 }),
      locked(cls('fill'), { flex: 1, ...column, ...bare }),
      locked(`:is(${blocks.join(', ')})${later}`, { 'margin-top': `${gap}px` }),
      // One pixel tall and pulled back by one, so a rule takes no room and can't push anything down.
      locked(cls('divider'), {
        height: '1px',
        margin: '0 0 -1px',
        padding: 0,
        border: 0,
        background: 'color-mix(in srgb, currentColor 16%, transparent)',
      }),
      locked(`${cls('divider')}${later}`, { 'margin-top': `${gap}px` }),
      locked(cls('media'), { display: 'block', ...bare, 'object-fit': 'cover' }),
      locked(cls('list'), { display: 'block', ...bare, 'list-style': 'none' }),
      locked(`${cls('list')} > li`, { display: 'grid', 'grid-template-columns': `${indent}px 1fr`, ...bare }),
      locked(cls('inline'), { ...column, ...bare }),
      locked(`${cls('inline')} > span`, { display: 'flex', 'align-items': 'flex-start', 'column-gap': `${inlineGap}px`, ...bare }),
      locked(cls('icon'), { display: 'block', flex: 'none', ...bare }),
      locked(`${cls('icon')} > svg`, { display: 'block', width: '100%', height: '100%' }),
      locked(`${cls('columns')}:not(${cls('joined')})`, { 'column-gap': `${gutter}px` }),
      // Columns too narrow to sit side by side: one under the other, spaced like any other blocks.
      locked(cls('stack'), { ...column, ...bare }),
      // Tags sit the same distance apart across a row as the rows sit from each other.
      locked(cls('tags'), { ...column, ...bare }),
      locked(`${cls('tags')} > span`, { display: 'flex', 'align-items': 'flex-start', 'column-gap': `${inlineGap}px`, ...bare }),
      locked(`${cls('tags')} > span${later}`, { 'margin-top': `${inlineGap}px` }),
      locked(cls('table'), { display: 'block', ...bare }),
      locked(cls('row'), { display: 'grid', 'align-items': 'start', 'column-gap': `${gutter}px`, margin: 0, padding: `${rowPadding}px 0`, border: 0 }),
      // Like a block of text, a table runs from the capitals of its first row to the baseline of its last.
      locked(`${cls('row')}:first-child`, { 'padding-top': 0 }),
      locked(`${cls('row')}:last-child`, { 'padding-bottom': 0 }),
      locked(`${cls('row')} > [data-align="end"]`, { 'text-align': 'right' }),
      locked(`${cls('row')}${later}`, { 'box-shadow': '0 -1px 0 color-mix(in srgb, currentColor 16%, transparent)' }),
      // A classic scrollbar would take width nobody accounted for, so the list scrolls without one.
      locked(cls('virtual'), { position: 'relative', 'overflow-y': 'auto', 'scrollbar-width': 'none', ...bare }),
      locked(`${cls('virtual')} > div`, { position: 'relative', ...bare }),
      locked(`${cls('virtual')} > div > div`, { position: 'absolute', left: 0, right: 0, ...column, ...bare }),
    )
  }
  rules.push(
    // Tops aligned, never centred: centring can land content on a half step.
    locked(cls('split'), { display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-start', ...bare }),
    // Stretched, so cards in a row are one height: the tallest, which is on the grid like the rest.
    locked(cls('columns'), { display: 'grid', 'grid-auto-flow': 'column', 'grid-auto-columns': '1fr', 'align-items': 'stretch', ...bare }),
    // Inside these, position comes from the container, not from the child's own space.
    locked(
      `:is(${['split', 'control', 'columns', 'row'].map(cls).join(', ')}, ${cls('inline')} > span, ${cls('tags')} > span, ${cls('list')} > li) > *${later}`,
      { 'margin-top': 0 },
    ),
  )

  const controls = {} as Record<Control, ResolvedControl<Name>>
  for (const kind of Object.keys(config.controls ?? {}) as Control[]) {
    const spec = config.controls![kind]
    const height = px(spec.height, `controls.${kind}.height`)
    const icon = px(spec.icon ?? 0, `controls.${kind}.icon`)
    const iconGap = px(spec.iconGap ?? 0, `controls.${kind}.iconGap`)
    const paddingX = px(spec.paddingX ?? 0, `controls.${kind}.paddingX`)
    // Centre the icon and label as one block, then snap up to the grid.
    const content = icon + iconGap + styles[spec.text].capHeight
    const offset = Math.floor((height - content) / 2 / grid) * grid
    if (offset < 0) throw new Error(`[type] controls.${kind} is too short for its content.`)
    controls[kind] = { text: spec.text, height, paddingX }
    const selector = cls(`control-${kind}`)
    rules.push(
      locked(selector, {
        ...column,
        'align-items': 'center',
        'align-self': paddingX ? 'flex-start' : 'stretch',
        'box-sizing': 'border-box',
        height: `${height}px`,
        margin: 0,
        padding: `${offset}px ${paddingX}px 0`,
        border: 0,
      }),
      `${selector} { font: inherit; color: inherit; background: none; cursor: pointer; }`,
      `${selector}${cls('tag')} { cursor: inherit; }`,
      locked(`${selector} > svg`, { flex: 'none', width: `${icon}px`, height: `${icon}px`, margin: `0 0 ${iconGap}px` }),
    )
  }

  const fields = {} as Record<Field, ResolvedField<Name>>
  for (const kind of Object.keys(config.fields ?? {}) as Field[]) {
    const spec = config.fields![kind]
    const height = px(spec.height, `fields.${kind}.height`)
    const labelGap = px(spec.labelGap, `fields.${kind}.labelGap`)
    const paddingX = px(spec.paddingX, `fields.${kind}.paddingX`)
    const typed = styles[spec.text]
    // Put the typed text's baseline where a centred, grid-snapped block of capitals would end.
    const baseline = Math.floor((height - typed.capHeight) / 2 / grid) * grid + typed.capHeight
    const paddingTop = baseline - baselineOffset[spec.text]
    const paddingBottom = height - paddingTop - typed.leading
    if (paddingTop < 0 || paddingBottom < 0) throw new Error(`[type] fields.${kind} is too short for its text.`)
    fields[kind] = { text: spec.text, label: spec.label, help: spec.help ?? spec.label, height, labelGap }
    const selector = cls(`field-${kind}`)
    rules.push(
      locked(selector, { ...column, ...bare }),
      locked(`${selector} > input`, {
        display: 'block',
        'box-sizing': 'border-box',
        width: '100%',
        height: `${height}px`,
        margin: `${labelGap}px 0 0`,
        padding: `${paddingTop}px ${paddingX}px ${paddingBottom}px`,
        border: 0,
        'font-family': `"${fontFamily}", ${fallback}`,
        'font-size': `${typed.fontSize}px`,
        'line-height': `${typed.leading}px`,
        'letter-spacing': `${typed.letterSpacing}px`,
      }),
      locked(`${selector} > ${text}${later}`, { 'margin-top': `${labelGap}px` }),
    )
  }

  const line = `${prefix}--line`
  const debug = `[data-type-grid] ${text}`
  rules.push(
    locked(`.${line}`, { display: 'block', 'white-space': 'pre', margin: 0, padding: 0 }),
    // A space between two runs, drawn at exactly the width it was measured at.
    locked(`.${line} > [data-type-gap]`, { display: 'inline-block', overflow: 'hidden', 'vertical-align': 'top' }),
    // Debug marks, switched on by <Frame grid>: each block is shaded from cap
    // height to last baseline, and every baseline is marked on the pixel row under it.
    `${debug} { background-color: rgb(230 0 126 / 0.12); }`,
    `${debug}:not(:has(> .${line})) { box-shadow: 0 1px 0 ${MARK}; background-image: linear-gradient(to bottom, ${MARK} 1px, transparent 1px); background-size: 100% var(--type-leading); background-position: 0 var(--type-cap); }`,
    `[data-type-grid] .${line} { position: relative; }`,
    `[data-type-grid] .${line}::after { content: ""; position: absolute; left: 0; right: 0; top: var(--type-baseline); height: 1px; background: ${MARK}; }`,
    `@media print { ${cls('grid')} { display: none; } }`,
  )

  const all = Object.values<ResolvedStyle>(styles)
  return {
    grid,
    prefix,
    styles,
    layout,
    controls,
    fields,
    elements: config.elements ?? {},
    hyphenate: config.hyphenate,
    lineClassName: line,
    css: rules.join('\n'),
    fonts: [...new Set(all.flatMap((style) => [style.font, ...Object.values(style.fonts)]))],
  }
}

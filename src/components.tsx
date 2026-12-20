import { Children, Fragment, isValidElement } from 'react'
import type { CSSProperties, ComponentPropsWithoutRef, ElementType, ReactElement, ReactNode } from 'react'
import { Text } from './Text'
import { WidthContext, useType, useWidth } from './context'
import { toRuns } from './inline'
import { blockHeight, layoutRuns } from './layout'
import type { LayoutOptions } from './layout'
import { hooks, measureElement, measureFlow, measures } from './measure'
import type { AnySystem, MeasureContext } from './measure'
import type { ControlName, FieldName, VariantName } from './register'

/**
 * None of these components takes a size, a gap or a `style`. All spacing comes
 * from the type system's style sheet, so a screen built from them cannot leave
 * the grid. `className` is for paint: colour, radius, shadow.
 *
 * Each component is followed by its height rule, which is how a tree's height
 * is known without rendering it.
 */
type Polymorphic<E extends ElementType, Own = object> = Own & { as?: E; children?: ReactNode } & Omit<
    ComponentPropsWithoutRef<E>,
    keyof Own | 'as' | 'children' | 'style'
  >

function classes(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(' ')
}

function layoutOf(system: AnySystem) {
  if (!system.layout) throw new Error('[type] This type system has no `layout`. Add one to defineStyles.')
  return system.layout
}

/** The width handed down by the enclosing layout. Layout components can't work without one. */
function useKnownWidth(component: string) {
  const width = useWidth()
  if (width === undefined) throw new Error(`[type] <${component}> needs a known width. Put it inside a <Frame>.`)
  return width
}

// ---------------------------------------------------------------- plain HTML

/**
 * Lets a container take plain HTML: headings and paragraphs become `Text` in
 * the style the style sheet maps them to, lists become `List`, `<hr>` becomes
 * `Divider` and `<img>` becomes `Media`. Any other raw element could be any
 * size, so it is an error, not a silent hole in the grid.
 */
function normalize(children: ReactNode, system: AnySystem, where: string): ReactElement[] {
  const out: ReactElement[] = []
  Children.toArray(children).forEach((child) => {
    if (!isValidElement<Record<string, unknown> & { children?: ReactNode }>(child)) {
      if (typeof child === 'string' || typeof child === 'number') {
        throw new Error(`[type] Loose text in a <${where}>: "${String(child).slice(0, 40)}". Wrap it in <p> or <Text>.`)
      }
      return
    }
    const { type, props, key } = child
    if (type === Fragment) return void out.push(...normalize(props.children, system, where))
    if (typeof type !== 'string') return void out.push(child)

    const variant = system.elements[type as keyof AnySystem['elements']]
    if (type === 'ul' || type === 'ol') {
      if (!system.elements.li) throw new Error('[type] To use lists, map `li` to a style in `elements`.')
      const items = Children.toArray(props.children)
        .filter(isValidElement<{ children?: ReactNode }>)
        .map((item, i) => <Fragment key={i}>{item.props.children}</Fragment>)
      out.push(
        <List key={key} variant={system.elements.li as VariantName} ordered={type === 'ol'}>
          {items}
        </List>,
      )
    } else if (variant) {
      out.push(<Text key={key} {...props} variant={variant as VariantName} as={type as ElementType} />)
    } else if (type === 'hr') {
      out.push(<Divider key={key} />)
    } else if (type === 'img') {
      const { width, height, ...rest } = props
      if (!Number(width) || !Number(height)) {
        throw new Error('[type] <img> needs `width` and `height` attributes, so its shape is known before it loads.')
      }
      out.push(<Media key={key} {...rest} ratio={Number(width) / Number(height)} />)
    } else {
      throw new Error(
        `[type] <${type}> can't go in a <${where}>: its size is unknown. Use a layout component, or map the tag in \`elements\`.`,
      )
    }
  })
  return out
}
hooks.normalize = normalize

// --------------------------------------------------------------------- text

type TextMeasureProps = LayoutOptions & { variant: string; children?: ReactNode }

measures.set(Text, ({ variant, children, maxLines, balance, justify }: TextMeasureProps, { system, width }) => {
  const style = system.styles[variant]
  const { height } = layoutRuns(style, toRuns(children), width, { maxLines, balance, justify }, system.hyphenate)
  return { height, spaceBefore: style.spaceBefore }
})

// -------------------------------------------------------------------- frame

type FrameProps = {
  /** The screen's width, in px. Everything inside derives its width from this. */
  width: number
  /** The screen's height, in px. Rounded down to the grid; the frame grows if its content is taller. */
  height?: number
  /** Pinned to the bottom of the frame. */
  footer?: ReactNode
  /** Draw the baseline grid and column guides, and mark the baseline of every `Text`. */
  grid?: boolean
}

/** The root of a layout: a screen of known width, holding sections. */
export function Frame<E extends ElementType = 'div'>(props: Polymorphic<E, FrameProps>) {
  const { width, height, footer, grid, as, className, children, ...rest } = props
  const { system } = useType()
  const layout = layoutOf(system)
  const { prefix } = system
  const minHeight = height === undefined ? undefined : Math.floor(height / system.grid) * system.grid
  const Tag: ElementType = as ?? 'div'
  return (
    <Tag
      {...rest}
      className={classes(`${prefix}--frame`, className)}
      data-type-grid={grid ? '' : undefined}
      data-type-step={system.grid}
      style={{ width, minHeight }}
    >
      <WidthContext value={width}>
        <div className={`${prefix}--body`}>{normalize(children, system, 'Frame')}</div>
        {footer}
      </WidthContext>
      {grid && <GridOverlay step={system.grid} className={`${prefix}--grid`} {...layout} />}
    </Tag>
  )
}

type OverlayProps = { step: number; className: string; margin: number; gutter: number; columns: number }

function GridOverlay({ step, className, margin, gutter, columns }: OverlayProps) {
  const layer: CSSProperties = { position: 'absolute', inset: 0, pointerEvents: 'none' }
  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        ...layer,
        // A line on the pixel row under every grid step, which is where text sits.
        backgroundImage: 'linear-gradient(to bottom, rgb(0 140 255 / 0.3) 1px, transparent 1px)',
        backgroundSize: `100% ${step}px`,
      }}
    >
      {Array.from({ length: columns }, (_, i) => (
        <div
          key={i}
          style={{
            ...layer,
            left: `calc(${margin}px + ${i} * (100% - ${margin * 2 - gutter}px) / ${columns})`,
            width: `calc((100% - ${margin * 2 + gutter * (columns - 1)}px) / ${columns})`,
            background: 'rgb(230 0 126 / 0.04)',
          }}
        />
      ))}
    </div>
  )
}

// ----------------------------------------------------------------- sections

/** A band of content between the page margins. Sections space themselves apart. */
export function Section<E extends ElementType = 'section'>(props: Polymorphic<E>) {
  const { as, className, children, ...rest } = props
  const { system } = useType()
  const width = useKnownWidth('Section')
  const Tag: ElementType = as ?? 'section'
  return (
    <Tag {...rest} className={classes(`${system.prefix}--section`, className)}>
      <WidthContext value={width - layoutOf(system).margin * 2}>{normalize(children, system, 'Section')}</WidthContext>
    </Tag>
  )
}

measures.set(Section, ({ children }: { children?: ReactNode }, { system, width }) => {
  const { margin, sectionGap } = layoutOf(system)
  return { height: measureFlow(children, { system, width: width - margin * 2 }, 'Section'), spaceBefore: sectionGap }
})

type SurfaceProps = {
  /**
   * Content pinned to the bottom of the surface, such as a card's button. It matters when the
   * surface is stretched to match a taller neighbour in `<Columns>`: the footers then line up.
   */
  footer?: ReactNode
}

/** A padded container, such as a card. */
export function Surface<E extends ElementType = 'div'>(props: Polymorphic<E, SurfaceProps>) {
  const { footer, as, className, children, ...rest } = props
  const { system } = useType()
  const width = useKnownWidth('Surface')
  const content = normalize(children, system, 'Surface')
  const Tag: ElementType = as ?? 'div'
  return (
    <Tag {...rest} className={classes(`${system.prefix}--surface`, className)}>
      <WidthContext value={width - layoutOf(system).inset * 2}>
        {/* With a footer, the content takes up the slack, so the footer keeps its usual space above. */}
        {footer === undefined ? content : <div className={`${system.prefix}--fill`}>{content}</div>}
        {footer !== undefined && normalize(footer, system, 'Surface')}
      </WidthContext>
    </Tag>
  )
}

measures.set(Surface, ({ footer, children }: SurfaceProps & { children?: ReactNode }, { system, width }) => {
  const { inset, gap } = layoutOf(system)
  const content = measureFlow([children, footer], { system, width: width - inset * 2 }, 'Surface')
  return { height: content + inset * 2, spaceBefore: gap }
})

type ColumnsProps = {
  /** Columns that touch, with no gutter between them: a segmented control, a tab bar. */
  joined?: boolean
}

/** How wide each column is, and whether there is room for them side by side at all. */
function columnLayout(system: AnySystem, width: number, count: number, joined?: boolean) {
  const gutter = joined ? 0 : (system.layout?.gutter ?? 0)
  const column = count === 0 ? width : (width - gutter * (count - 1)) / count
  const stacked = !joined && count > 1 && column < (system.layout?.minColumn ?? 0)
  return { column: stacked ? width : column, stacked }
}

/**
 * Children side by side in columns of equal width, a gutter apart. When the
 * columns would be narrower than the style sheet's `minColumn`, they stack.
 */
export function Columns<E extends ElementType = 'div'>(props: Polymorphic<E, ColumnsProps>) {
  const { joined, as, className, children, ...rest } = props
  const { system } = useType()
  const width = useKnownWidth('Columns')
  const { column, stacked } = columnLayout(system, width, Children.count(children), joined)
  const { prefix } = system
  const Tag: ElementType = as ?? 'div'
  return (
    <Tag {...rest} className={classes(stacked ? `${prefix}--stack` : `${prefix}--columns`, joined && `${prefix}--joined`, className)}>
      <WidthContext value={column}>{children}</WidthContext>
    </Tag>
  )
}

measures.set(Columns, ({ joined, children }: ColumnsProps & { children?: ReactNode }, { system, width }) => {
  const cells = Children.toArray(children).filter(isValidElement)
  const { column, stacked } = columnLayout(system, width, cells.length, joined)
  const context = { system, width: column }
  const height = stacked
    ? measureFlow(cells, context, 'Columns')
    : Math.max(0, ...cells.map((cell) => measureElement(cell, context).height))
  return { height, spaceBefore: layoutOf(system).gap }
})

/** A rule between blocks. It takes no height, so it can't shift what follows. */
export function Divider({ className }: { className?: string }) {
  const { system } = useType()
  return <hr className={classes(`${system.prefix}--divider`, className)} />
}

measures.set(Divider, (_props: object, { system }) => ({ height: 0, spaceBefore: layoutOf(system).gap }))

// -------------------------------------------------------------------- media

type MediaProps = {
  /** Width divided by height, e.g. `16 / 9`. The height is rounded to the grid. */
  ratio: number
}

function mediaHeight({ system, width }: MeasureContext, ratio: number) {
  return Math.max(system.grid, Math.round(width / ratio / system.grid) * system.grid)
}

/** An image, video or other box whose shape is known before it loads. */
export function Media<E extends ElementType = 'img'>(props: Polymorphic<E, MediaProps>) {
  const { ratio, as, className, children, ...rest } = props
  const { system } = useType()
  const width = useKnownWidth('Media')
  const Tag: ElementType = as ?? 'img'
  return (
    <Tag {...rest} className={classes(`${system.prefix}--media`, className)} style={{ width, height: mediaHeight({ system, width }, ratio) }}>
      {children}
    </Tag>
  )
}

measures.set(Media, ({ ratio }: MediaProps, context) => ({
  height: mediaHeight(context, ratio),
  spaceBefore: layoutOf(context.system).gap,
}))

// ------------------------------------------------------------ rows of text

type SplitProps = {
  /** The text style of both ends. Its `spaceBefore` sets the space above the row. */
  variant: VariantName
  start: string
  end: string
}

/** One line with text at each end, such as a card's footer. */
export function Split<E extends ElementType = 'div'>(props: Polymorphic<E, SplitProps>) {
  const { variant, start, end, as, className, children: _children, ...rest } = props
  const { prefix } = useType().system
  const Tag: ElementType = as ?? 'div'
  return (
    <Tag {...rest} className={classes(`${prefix}--split`, `${prefix}--in-${variant}`, className)}>
      {/* Content-sized: no width is known in advance, and none is needed for a single line. */}
      <WidthContext value={undefined}>
        <Text variant={variant} as="span">
          {start}
        </Text>
        <Text variant={variant} as="span">
          {end}
        </Text>
      </WidthContext>
    </Tag>
  )
}

measures.set(Split, ({ variant }: { variant: string }, { system }) => {
  const style = system.styles[variant]
  return { height: style.capHeight, spaceBefore: style.spaceBefore }
})

/** An icon as tall as the capitals of the text it sits in. For use inside `Inline`. */
export function Icon({ children, className }: { children: ReactNode; className?: string }) {
  const { system } = useType()
  return (
    <span aria-hidden="true" className={classes(`${system.prefix}--icon`, className)}>
      {children}
    </span>
  )
}

type InlineProps = { variant: VariantName }

/** Breaks short items (labels, tags, icons) into rows, by arithmetic. */
function inlineRows(children: ReactNode, variant: string, { system, width }: MeasureContext) {
  const style = system.styles[variant]
  const gap = layoutOf(system).inlineGap
  const rows: ReactNode[][] = [[]]
  let used = 0
  Children.toArray(children).forEach((child) => {
    const isText = typeof child === 'string' || typeof child === 'number'
    if (!isText && !(isValidElement(child) && child.type === Icon)) {
      throw new Error('[type] <Inline> holds strings and <Icon>s only.')
    }
    const itemWidth = isText ? layoutRuns(style, [{ text: String(child) }], Infinity).lines[0]?.width ?? 0 : style.capHeight
    const row = rows[rows.length - 1]
    if (row.length > 0 && used + gap + itemWidth > width) {
      rows.push([child])
      used = itemWidth
    } else {
      used += (row.length > 0 ? gap : 0) + itemWidth
      row.push(child)
    }
  })
  return rows
}

/** Short items side by side on one baseline: an icon and its label, a run of tags. Wraps onto more rows. */
export function Inline<E extends ElementType = 'div'>(props: Polymorphic<E, InlineProps>) {
  const { variant, as, className, children, ...rest } = props
  const { system, ready } = useType()
  const width = useKnownWidth('Inline')
  // Before the fonts load nothing can be measured, so everything goes on one row.
  const rows = ready ? inlineRows(children, variant, { system, width }) : [Children.toArray(children)]
  const Tag: ElementType = as ?? 'div'
  return (
    <Tag {...rest} className={classes(`${system.prefix}--inline`, `${system.prefix}--in-${variant}`, className)}>
      <WidthContext value={undefined}>
        {rows.map((row, i) => (
          <span key={i}>
            {row.map((item, j) =>
              isValidElement(item) ? (
                <Fragment key={j}>{item}</Fragment>
              ) : (
                <Text key={j} variant={variant} as="span">
                  {item}
                </Text>
              ),
            )}
          </span>
        ))}
      </WidthContext>
    </Tag>
  )
}

measures.set(Inline, ({ variant, children }: InlineProps & { children?: ReactNode }, context) => {
  const style = context.system.styles[variant]
  return { height: blockHeight(style, inlineRows(children, variant, context).length), spaceBefore: style.spaceBefore }
})

// --------------------------------------------------------------------- list

type ListProps = {
  /** The text style of the items. Its `spaceBefore` also separates them. */
  variant: VariantName
  ordered?: boolean
}

/** A list whose markers hang in a gutter, so every line of every item starts at the same edge. */
export function List(props: Polymorphic<'ul', ListProps>) {
  const { variant, ordered, className, children, ...rest } = props
  const { system } = useType()
  const width = useKnownWidth('List')
  const Tag: ElementType = ordered ? 'ol' : 'ul'
  return (
    <Tag {...rest} className={classes(`${system.prefix}--list`, `${system.prefix}--in-${variant}`, className)}>
      {Children.toArray(children).map((item, i) => (
        <li key={i}>
          <WidthContext value={undefined}>
            <Text variant={variant} as="span" aria-hidden="true">
              {ordered ? `${i + 1}.` : '•'}
            </Text>
          </WidthContext>
          <WidthContext value={width - layoutOf(system).indent}>
            <Text variant={variant} as="div">
              {isValidElement<{ children?: ReactNode }>(item) && item.type === Fragment ? item.props.children : item}
            </Text>
          </WidthContext>
        </li>
      ))}
    </Tag>
  )
}

measures.set(List, ({ variant, children }: ListProps & { children?: ReactNode }, { system, width }) => {
  const style = system.styles[variant]
  const itemWidth = width - layoutOf(system).indent
  const heights = Children.toArray(children).map((item) => {
    const content = isValidElement<{ children?: ReactNode }>(item) && item.type === Fragment ? item.props.children : item
    return layoutRuns(style, toRuns(content), itemWidth).height
  })
  const height = heights.reduce((total, h, i) => total + h + (i > 0 ? style.spaceBefore : 0), 0)
  return { height, spaceBefore: style.spaceBefore }
})

// ----------------------------------------------------------------- controls

type ControlProps = {
  /** Which control from the style sheet: it fixes the height, the label style and the icon size. */
  kind: ControlName
  label: string
  /** An `<svg>`, drawn above the label. */
  icon?: ReactNode
}

/** A pressable of fixed height. The label is placed on the grid for you. */
export function Control(props: Polymorphic<'button', ControlProps>) {
  const { kind, label, icon, className, children: _children, ...rest } = props
  const { system } = useType()
  const { prefix } = system
  return (
    <button type="button" {...rest} className={classes(`${prefix}--control`, `${prefix}--control-${kind}`, className)}>
      {icon}
      <WidthContext value={undefined}>
        <Text variant={system.controls[kind].text as VariantName} as="span">
          {label}
        </Text>
      </WidthContext>
    </button>
  )
}

measures.set(Control, ({ kind }: { kind: string }, { system }) => ({
  height: system.controls[kind].height,
  spaceBefore: layoutOf(system).gap,
}))

type TagsProps = {
  /** Which control from the style sheet gives the tags their height, text style and side padding. */
  kind: ControlName
  /** One string per tag. */
  children: string | string[]
}

/** Breaks tags into rows. A tag is as wide as its text and its side padding. */
function tagRows(labels: string[], kind: string, { system, width }: MeasureContext) {
  const spec = system.controls[kind]
  const gap = layoutOf(system).inlineGap
  const rows: string[][] = [[]]
  let used = 0
  for (const label of labels) {
    const tag = (layoutRuns(system.styles[spec.text], [{ text: label }], Infinity).lines[0]?.width ?? 0) + spec.paddingX * 2
    const row = rows[rows.length - 1]
    if (row.length > 0 && used + gap + tag > width) {
      rows.push([label])
      used = tag
    } else {
      used += (row.length > 0 ? gap : 0) + tag
      row.push(label)
    }
  }
  return rows
}

const labelsOf = (children: string | string[]) => (Array.isArray(children) ? children : [children])

/**
 * A set of tags, wrapping onto as many rows as it needs. The space between two
 * tags is the same across a row as between rows.
 */
export function Tags({ kind, children, className }: TagsProps & { className?: string }) {
  const { system, ready } = useType()
  const width = useKnownWidth('Tags')
  const { prefix } = system
  const labels = labelsOf(children)
  // Before the fonts load nothing can be measured, so everything goes on one row.
  const rows = ready ? tagRows(labels, kind, { system, width }) : [labels]
  return (
    <div className={classes(`${prefix}--tags`, className)}>
      <WidthContext value={undefined}>
        {rows.map((row, i) => (
          <span key={i}>
            {row.map((label, j) => (
              <span key={j} className={`${prefix}--control ${prefix}--control-${kind} ${prefix}--tag`}>
                <Text variant={system.controls[kind].text as VariantName} as="span">
                  {label}
                </Text>
              </span>
            ))}
          </span>
        ))}
      </WidthContext>
    </div>
  )
}

measures.set(Tags, ({ kind, children }: TagsProps, context) => {
  const { gap, inlineGap } = layoutOf(context.system)
  const rows = tagRows(labelsOf(children), kind, context).length
  return { height: rows * context.system.controls[kind].height + (rows - 1) * inlineGap, spaceBefore: gap }
})

type FieldProps = {
  /** Which field from the style sheet: it fixes the box height and the text styles. */
  kind: FieldName
  label: string
  /** A line of guidance or an error, under the box. */
  help?: string
}

/**
 * A labelled text input. What is typed sits on the grid, like any other text.
 * The label and the help text carry `data-type-part`, so CSS can paint them apart.
 */
export function Field(props: Polymorphic<'input', FieldProps>) {
  const { kind, label, help, className, children: _children, ...rest } = props
  const { system } = useType()
  const spec = system.fields[kind]
  return (
    <label className={classes(`${system.prefix}--field`, `${system.prefix}--field-${kind}`, className)}>
      <Text variant={spec.label as VariantName} as="span" data-type-part="label">
        {label}
      </Text>
      <input {...rest} />
      {help !== undefined && (
        <Text variant={spec.help as VariantName} as="span" data-type-part="help">
          {help}
        </Text>
      )}
    </label>
  )
}

measures.set(Field, ({ kind, label, help }: { kind: string; label: string; help?: string }, { system, width }) => {
  const spec = system.fields[kind]
  const lines = (style: string, text: string) => layoutRuns(system.styles[style], [{ text }], width).height
  const helpHeight = help === undefined ? 0 : spec.labelGap + lines(spec.help, help)
  return { height: lines(spec.label, label) + spec.labelGap + spec.height + helpHeight, spaceBefore: layoutOf(system).gap }
})

// -------------------------------------------------------------------- table

type TableColumn = {
  title: string
  /** Share of the width, relative to the other columns. Defaults to 1. */
  weight?: number
  align?: 'start' | 'end'
  /** Cut this column's cells after this many lines, ending in an ellipsis. */
  maxLines?: number
}

type TableProps = {
  /** The text style of the cells. */
  variant: VariantName
  /** The text style of the header row. Defaults to `variant`. */
  headVariant?: VariantName
  columns: TableColumn[]
  rows: string[][]
}

/** The width of each column: its share of what is left once the gutters between columns are taken out. */
function columnWidths(system: AnySystem, columns: TableColumn[], width: number) {
  const total = columns.reduce((sum, column) => sum + (column.weight ?? 1), 0)
  const available = width - layoutOf(system).gutter * (columns.length - 1)
  return columns.map((column) => (available * (column.weight ?? 1)) / total)
}

/** Rows of text in columns. Every cell is broken at its column's width, so rows land on the grid. */
export function Table({ variant, headVariant = variant, columns, rows, className }: TableProps & { className?: string }) {
  const { system } = useType()
  const width = useKnownWidth('Table')
  const widths = columnWidths(system, columns, width)
  const template = widths.map((w) => `${w}px`).join(' ')
  const row = (cells: string[], style: VariantName, key: number, header: boolean) => (
    <div key={key} role="row" className={`${system.prefix}--row`} style={{ gridTemplateColumns: template }}>
      {columns.map((column, i) => (
        <WidthContext key={i} value={widths[i]}>
          <Text
            variant={style}
            as="div"
            role={header ? 'columnheader' : 'cell'}
            data-align={column.align === 'end' ? 'end' : undefined}
            maxLines={header ? undefined : column.maxLines}
          >
            {cells[i] ?? ''}
          </Text>
        </WidthContext>
      ))}
    </div>
  )
  return (
    <div role="table" className={classes(`${system.prefix}--table`, className)}>
      {row(
        columns.map((column) => column.title),
        headVariant,
        -1,
        true,
      )}
      {rows.map((cells, i) => row(cells, variant, i, false))}
    </div>
  )
}

measures.set(Table, ({ variant, headVariant = variant, columns, rows }: TableProps, { system, width }) => {
  const { rowPadding, gap } = layoutOf(system)
  const widths = columnWidths(system, columns, width)
  const rowHeight = (cells: string[], style: string, header: boolean) =>
    rowPadding * 2 +
    Math.max(
      0,
      ...columns.map((column, i) => {
        const maxLines = header ? undefined : column.maxLines
        return layoutRuns(system.styles[style], [{ text: cells[i] ?? '' }], widths[i], { maxLines }).height
      }),
    )
  const head = rowHeight(
    columns.map((column) => column.title),
    headVariant,
    true,
  )
  // The first row has no padding above it and the last none below.
  return { height: rows.reduce((total, cells) => total + rowHeight(cells, variant, false), head) - rowPadding * 2, spaceBefore: gap }
})

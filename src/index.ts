/**
 * Exact typography for React, built on Capsize (vertical trim) and Pretext
 * (line breaking).
 *
 * Every size lives in one style sheet, in whole grid steps:
 *
 *   const ui = defineStyles({
 *     prefix: 'ui',
 *     fontFamily: 'Inter Variable',
 *     fontMetrics: interMetrics,          // from '@capsizecss/metrics/inter'
 *     grid: 4,
 *     styles: {
 *       title: { capHeight: 4, leading: 7, weight: 650 },
 *       body: { capHeight: 3, leading: 6, spaceBefore: 4 },
 *     },
 *     layout: { top: 6, margin: 4, sectionGap: 6, inset: 4, gap: 4, indent: 4, inlineGap: 2, rowPadding: 3, columns: 4, gutter: 4 },
 *     elements: { h2: 'title', p: 'body', li: 'body' },
 *   })
 *
 * The components take content and nothing else. They accept no sizes, gaps,
 * padding or inline styles, so a screen built from them cannot leave the grid:
 *
 *   <TypeProvider system={ui}>
 *     <Frame width={390}>
 *       <Section>
 *         <Surface>
 *           <Text variant="title" as="h2" balance>Even lines</Text>
 *           <Text variant="body" maxLines={2}>Clamped to two lines with an ellipsis…</Text>
 *         </Surface>
 *       </Section>
 *     </Frame>
 *   </TypeProvider>
 *
 * With `elements` mapped, plain HTML works too: `<h2>`, `<p>`, `<ul>`, `<hr>`
 * and `<img width height>` inside a container become the components above.
 * Any other raw element is an error, because its size would be unknown.
 *
 * Layout is arithmetic: `Frame` states a width, `Section`, `Surface` and
 * `Columns` narrow it, and `Text` breaks its lines at whatever width reaches
 * it. `measureNode` gives the height of any tree of these components without
 * rendering it. Nothing is measured in the DOM.
 */
export { Text } from './Text'
export type { TextProps } from './Text'
export { TypeProvider } from './TypeProvider'
export { VirtualList } from './VirtualList'
export {
  Columns,
  Control,
  Divider,
  Field,
  Frame,
  Icon,
  Inline,
  List,
  Media,
  Section,
  Split,
  Surface,
  Table,
  Tags,
} from './components'
export { useGridToggle, useType, useViewport, useWidth } from './context'
export { blockHeight, layoutRuns, layoutText } from './layout'
export type { LayoutOptions, Line, Run, TextLayout } from './layout'
export { measureNode } from './measure'
export type { Measured } from './measure'
export { optimalLines } from './optimal'
export type { OptimalLine } from './optimal'
export type { ControlName, FieldName, Register, VariantName } from './register'
export { defineStyles } from './system'
export type {
  ControlSpec,
  ElementMap,
  FieldSpec,
  LayoutSpec,
  ResolvedStyle,
  StyleSpec,
  TypeConfig,
  TypeSystem,
} from './system'

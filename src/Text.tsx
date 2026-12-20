import { Fragment, useMemo } from 'react'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { useType, useWidth } from './context'
import { toRuns } from './inline'
import { layoutRuns } from './layout'
import type { LayoutOptions } from './layout'
import type { VariantName } from './register'

type TextOwnProps = LayoutOptions & { variant: VariantName }

export type TextProps<E extends ElementType = 'p'> = TextOwnProps & { as?: E; children?: ReactNode } & Omit<
    ComponentPropsWithoutRef<E>,
    keyof TextOwnProps | 'as' | 'style' | 'children'
  >

/**
 * A block of text trimmed to its cap height and baseline, so the space around
 * it is exact and its height is a whole number of grid steps.
 *
 * Pretext breaks the lines at the width handed down by the enclosing layout
 * components, so the block's height is known before it renders and nothing is
 * measured in the DOM. Bold and italic inside it are measured in their own faces.
 *
 * It takes no spacing: the space above it comes from its style's `spaceBefore`.
 */
export function Text<E extends ElementType = 'p'>(props: TextProps<E>) {
  const { variant, as, maxLines, balance, justify, className, children, ...rest } = props
  const { system, ready } = useType()
  const width = useWidth()
  const style = system.styles[variant]

  const runs = toRuns(children)
  // The runs' text and faces are all that the line breaks depend on.
  const signature = runs.map((run) => `${run.bold ? 'b' : ''}${run.italic ? 'i' : ''}:${run.text}`).join('\u0000')
  const layout = useMemo(
    () => (ready && width ? layoutRuns(style, runs, width, { maxLines, balance, justify }, system.hyphenate) : null),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `signature` stands in for `runs`
    [ready, width, style, system, signature, maxLines, balance, justify],
  )

  const Tag: ElementType = as ?? 'p'
  return (
    <Tag
      {...rest}
      data-type-system={system.prefix}
      className={className ? `${style.className} ${className}` : style.className}
    >
      {layout
        ? layout.lines.map((line, i) => (
            <span key={i} className={system.lineClassName} style={line.stretch ? { wordSpacing: line.stretch } : undefined}>
              {line.fragments.map((fragment, j) => (
                <Fragment key={j}>
                  {fragment.gapBefore > 0 && <span data-type-gap="" style={{ width: fragment.gapBefore + line.stretch }}> </span>}
                  {runs[fragment.run].wrap(fragment.text, j)}
                </Fragment>
              ))}
            </span>
          ))
        : // Until the fonts load, or outside a Frame, the browser breaks the lines.
          children}
    </Tag>
  )
}

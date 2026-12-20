import { Children, Fragment, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import type { TypeSystem } from './system'

export type AnySystem = TypeSystem<string, string, string>

/** What a parent needs to know to place a block: its height, and the space above it when it isn't first. */
export type Measured = { height: number; spaceBefore: number }
export type MeasureContext = { system: AnySystem; width: number }
// oxlint-disable-next-line typescript/no-explicit-any -- each component registers a function over its own props
type MeasureFn = (props: any, context: MeasureContext) => Measured

/** The height rule of each layout component, registered next to the component it describes. */
export const measures = new Map<unknown, MeasureFn>()

/** Turns the plain HTML a container accepts into layout components. Set by the components module. */
export const hooks = {
  normalize: (children: ReactNode, _system: AnySystem, _where: string): ReactElement[] =>
    Children.toArray(children).filter(isValidElement),
}

/**
 * The height of a tree of layout components at a given width, by arithmetic:
 * nothing is rendered and nothing is read from the DOM.
 *
 * Your own components are expanded by calling them, so the ones you measure
 * must be plain functions of their props, without hooks.
 */
export function measureNode(node: ReactNode, context: MeasureContext): Measured {
  const elements = hooks.normalize(node, context.system, 'measured tree')
  if (elements.length === 1) return measureElement(elements[0], context)
  return { height: measureFlow(node, context, 'measured tree'), spaceBefore: 0 }
}

/** Height of children stacked in a column: each one's height, plus its space above when it isn't first. */
export function measureFlow(children: ReactNode, context: MeasureContext, where: string) {
  return hooks
    .normalize(children, context.system, where)
    .map((element) => measureElement(element, context))
    .reduce((total, box, i) => total + box.height + (i > 0 ? box.spaceBefore : 0), 0)
}

export function measureElement(element: ReactElement, context: MeasureContext): Measured {
  const rule = measures.get(element.type)
  if (rule) return rule(element.props, context)
  if (element.type === Fragment) return measureNode((element.props as { children?: ReactNode }).children, context)
  if (typeof element.type === 'function') {
    let rendered: ReactNode
    try {
      rendered = (element.type as (props: unknown) => ReactNode)(element.props)
    } catch (error) {
      const name = element.type.name || 'A component'
      throw new Error(`[type] ${name} can't be measured: it must be a plain function of its props, without hooks.`, {
        cause: error,
      })
    }
    return measureNode(rendered, context)
  }
  throw new Error('[type] Only layout components can be measured.')
}

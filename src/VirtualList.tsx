import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { WidthContext, useType, useWidth } from './context'
import { measureNode, measures } from './measure'

type VirtualListProps<Item> = {
  items: Item[]
  /**
   * Draws one item from layout components. It is called to work out heights,
   * so it and the components it uses must be plain functions, without hooks.
   */
  render: (item: Item, index: number) => ReactNode
  /** Height of the scrolling window, in px. Rounded down to the grid. */
  height: number
  className?: string
}

/**
 * A long list that only renders the rows in view. Every row's height is worked
 * out from its content before it exists, so the scrollbar is right from the
 * first frame and rows never jump as they appear.
 */
export function VirtualList<Item>({ items, render, height, className }: VirtualListProps<Item>) {
  const { system, ready } = useType()
  const width = useWidth()
  if (width === undefined) throw new Error('[type] <VirtualList> needs a known width. Put it inside a <Frame>.')
  const [scrollTop, setScrollTop] = useState(0)
  const viewport = Math.floor(height / system.grid) * system.grid

  const { tops, heights, total } = useMemo(() => {
    const tops: number[] = []
    const heights: number[] = []
    let total = 0
    if (ready) {
      items.forEach((item, i) => {
        const box = measureNode(render(item, i), { system, width })
        total += i > 0 ? box.spaceBefore : 0
        tops.push(total)
        heights.push(box.height)
        total += box.height
      })
    }
    return { tops, heights, total }
  }, [ready, items, render, system, width])

  // One screen of rows above and below the window is kept ready.
  const from = scrollTop - viewport
  const to = scrollTop + viewport * 2
  return (
    <div
      className={className ? `${system.prefix}--virtual ${className}` : `${system.prefix}--virtual`}
      style={{ height: viewport }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div style={{ height: total }}>
        <WidthContext value={width}>
          {tops.map((top, i) =>
            top + heights[i] < from || top > to ? null : (
              <div key={i} style={{ top }}>
                {render(items[i], i)}
              </div>
            ),
          )}
        </WidthContext>
      </div>
    </div>
  )
}

measures.set(VirtualList, ({ height }: { height: number }, { system }) => ({
  height: Math.floor(height / system.grid) * system.grid,
  spaceBefore: system.layout?.gap ?? 0,
}))

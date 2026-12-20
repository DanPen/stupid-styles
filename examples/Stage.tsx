import type { ReactNode } from 'react'
import { useGridToggle } from '../src'

type StageProps = {
  title: string
  /** One or two sentences on what the example shows. */
  note: string
  /** Buttons for the example, shown beside the grid switch. */
  actions?: ReactNode
  /** Draws the example. It is told whether the grid is on. */
  children: (grid: boolean) => ReactNode
}

/** The frame every example is shown in: what it is, the grid switch, and the example itself, centred. */
export function Stage({ title, note, actions, children }: StageProps) {
  const [grid, setGrid] = useGridToggle()
  return (
    <main className="stage">
      <header className="stage-header screen-only">
        <div>
          <h1>{title}</h1>
          <p>{note}</p>
        </div>
        <div className="stage-actions">
          <label>
            <input type="checkbox" checked={grid} onChange={(event) => setGrid(event.target.checked)} />
            Grid <kbd>G</kbd>
          </label>
          {actions}
        </div>
      </header>
      <div className="stage-body">{children(grid)}</div>
    </main>
  )
}

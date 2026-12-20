import { useEffect, useMemo, useState } from 'react'
import { GRID, fonts, guides, prepareEssay, styles, stylesheet, timedLayoutEssay } from './layout'
import { useGridToggle } from '../../src'
import './print.css'

/** Pretext measures with canvas, so every face has to be loaded before it runs. */
function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let cancelled = false
    Promise.all(fonts.map((font) => document.fonts.load(font))).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return ready
}

function PrintPage() {
  const ready = useFontsReady()
  const [showGrid, setShowGrid] = useGridToggle()

  const prepared = useMemo(() => (ready ? prepareEssay() : null), [ready])
  const result = useMemo(() => (prepared ? timedLayoutEssay(prepared) : null), [prepared])

  return (
    <div className="print-view">
      <style>{stylesheet}</style>

      <div className="print-toolbar">
        <label>
          <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
          Show grid <kbd>G</kbd>
        </label>
        <span>
          {result
            ? `${result.lineCount} lines on ${result.pages.length} A4 ${result.pages.length === 1 ? 'page' : 'pages'}, laid out in ${result.ms < 1 ? 'under 1' : result.ms.toFixed(1)} ms`
            : 'Loading fonts…'}
        </span>
        <button type="button" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <div className="sheets">
        {result?.pages.map((boxes, pageIndex) => (
          <article className="sheet" key={pageIndex}>
            {pageIndex === 0 && (
              <hr className="rule" style={{ left: result.rule.x, top: result.rule.y, width: result.rule.width }} />
            )}
            {boxes.map((box, i) => {
              const style = styles[box.style]
              return (
                <div
                  key={i}
                  className={['box', style.className, box.variant, box.width !== undefined && 'centred']
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    left: box.x,
                    top: box.baseline - style.capHeight,
                    width: box.width,
                    wordSpacing: box.wordSpacing,
                  }}
                >
                  {box.text}
                </div>
              )
            })}
            {showGrid && (
              <div className="grid-overlay" style={{ backgroundSize: `100% ${GRID}px` }}>
                {guides.columns.map((column) => (
                  <div
                    key={column.x}
                    className="column-guide"
                    style={{ left: column.x, width: column.width, top: guides.top, height: guides.bottom - guides.top }}
                  />
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}

export default PrintPage

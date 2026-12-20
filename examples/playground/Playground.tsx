import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FONT_FAMILY, TRIMMED_CLASS, capsize, layoutTrimmed, prepareText } from './typography'
import './Playground.css'

const SAMPLE =
  'Typography is the art and technique of arranging type to make written language legible, readable and appealing when displayed. Pretext predicts where every line breaks without touching the DOM, and Capsize trims each block to its cap height and baseline, so the two together tell you exactly how tall a paragraph will be before it renders.'

/** Pretext measures with canvas, so the web font has to be loaded first. */
function useFontReady(fontSize: number) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let cancelled = false
    document.fonts.load(`${fontSize}px "${FONT_FAMILY}"`).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [fontSize])
  return ready
}

function Playground() {
  const [text, setText] = useState(SAMPLE)
  const [width, setWidth] = useState(420)
  const [capHeight, setCapHeight] = useState(12)
  const [leading, setLeading] = useState(26)

  const textStyle = useMemo(() => ({ capHeight, leading }), [capHeight, leading])
  const { css, fontSize } = useMemo(() => capsize(textStyle), [textStyle])
  const fontReady = useFontReady(fontSize)

  const predicted = useMemo(() => {
    if (!fontReady) return null
    return layoutTrimmed(prepareText(text, fontSize), width, textStyle)
  }, [fontReady, text, fontSize, width, textStyle])

  const paragraphRef = useRef<HTMLParagraphElement>(null)
  const [domHeight, setDomHeight] = useState(0)
  useLayoutEffect(() => {
    if (paragraphRef.current) {
      setDomHeight(paragraphRef.current.getBoundingClientRect().height)
    }
  }, [fontReady, text, width, css])

  return (
    <main>
      <style>{css}</style>
      <h1>Pretext + Capsize</h1>

      <section className="controls">
        <label>
          Width <output>{width}px</output>
          <input type="range" min={160} max={720} value={width} onChange={(e) => setWidth(+e.target.value)} />
        </label>
        <label>
          Cap height <output>{capHeight}px</output>
          <input type="range" min={6} max={32} value={capHeight} onChange={(e) => setCapHeight(+e.target.value)} />
        </label>
        <label>
          Leading <output>{leading}px</output>
          <input type="range" min={10} max={64} value={leading} onChange={(e) => setLeading(+e.target.value)} />
        </label>
        <textarea value={text} rows={4} onChange={(e) => setText(e.target.value)} />
      </section>

      <section className="stats">
        <div>
          <span>Font size (Capsize)</span>
          <strong>{fontSize.toFixed(2)}px</strong>
        </div>
        <div>
          <span>Lines (Pretext)</span>
          <strong>{predicted ? predicted.lines.length : '…'}</strong>
        </div>
        <div>
          <span>Predicted height</span>
          <strong>{predicted ? `${predicted.height.toFixed(2)}px` : '…'}</strong>
        </div>
        <div>
          <span>DOM height</span>
          <strong>{domHeight.toFixed(2)}px</strong>
        </div>
      </section>

      <section className="columns">
        <figure>
          <figcaption>Browser layout, trimmed by Capsize</figcaption>
          <div className="frame" style={{ width }}>
            <p ref={paragraphRef} className={TRIMMED_CLASS}>
              {text}
            </p>
          </div>
        </figure>

        <figure>
          <figcaption>Lines laid out by Pretext</figcaption>
          <div className="frame" style={{ width }}>
            {predicted?.lines.map((line, i) => (
              <p key={i} className={`line ${TRIMMED_CLASS}`} style={{ marginTop: i === 0 ? 0 : leading - capHeight }}>
                {line.text}
              </p>
            ))}
          </div>
        </figure>
      </section>
    </main>
  )
}

export default Playground

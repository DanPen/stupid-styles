/**
 * Checks, in a real browser, that a page is on its baseline grid and that
 * nothing escaped the type system. For end-to-end tests:
 *
 *   import { test } from '@playwright/test'
 *   import { expectOnGrid } from '<this library>/testing'
 *
 *   test('checkout is on the grid', async ({ page }) => {
 *     await page.goto('/checkout')
 *     await expectOnGrid(page)
 *   })
 *
 * It needs only a `page` with `evaluate`, so it works with Playwright and
 * Puppeteer alike, and this file imports nothing.
 *
 * For every `<Frame>` on the page it checks that:
 *   - the baseline of every line of text is on the grid
 *   - the top and the height of every text block and layout box are on the grid
 *   - no line the library broke runs past the edge of its block
 *   - no text sits outside a text block, where nothing would place it
 */

export type GridOptions = {
  /**
   * For pages not built from `<Frame>`: the boxes that positions are measured
   * from, the elements that each hold one line of text, and the grid step in px.
   */
  root?: string
  lines?: string
  grid?: number
  /** How far off the grid, in px, still counts as on it. Defaults to 0.02, which only allows for rounding. */
  tolerance?: number
}

export type GridProblem = {
  /** What is wrong: a baseline, top or height off the grid, a line past its block's edge, or text outside any text block. */
  kind: 'baseline' | 'top' | 'height' | 'overflow' | 'stray'
  /** Where it is, in px from the top of its root (for `height`, the height). */
  at?: number
  /** How far off it is, in px. */
  off?: number
  element: string
  text: string
}

export type GridRoot = { root: string; step: number; lines: number; boxes: number; problems: GridProblem[] }
export type GridReport = { ok: boolean; roots: GridRoot[] }

/** A Playwright or Puppeteer page. */
// oxlint-disable-next-line typescript/no-explicit-any -- the two libraries type `evaluate` differently
type PageLike = { evaluate: (fn: any, arg?: any) => Promise<any> }

/**
 * The inspection itself. It runs inside the page, so it must stand alone: it
 * can't use anything from outside its own body.
 */
export function inspectGrid(options: GridOptions = {}): GridRoot[] {
  const tolerance = options.tolerance ?? 0.02
  const label = (node: Node) => (node.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const name = (element: Element) =>
    element.tagName.toLowerCase() + (element.classList.length ? `.${[...element.classList].join('.')}` : '')
  const round = (value: number) => Math.round(value * 1000) / 1000

  // A zero-size inline box sits on the baseline of the line it is in.
  const baselineOf = (line: Element) => {
    const probe = document.createElement('span')
    probe.style.cssText = 'display:inline-block;width:0;height:0'
    line.prepend(probe)
    const y = probe.getBoundingClientRect().bottom
    probe.remove()
    return y
  }

  const check = (root: Element, step: number, lines: Element[], boxes: Element[], stray: Text[]): GridRoot => {
    const rootTop = root.getBoundingClientRect().top
    // Where something sits in its root's content, wherever the scrolling boxes around it happen to be scrolled to.
    const scrolled = (element: Element) => {
      let offset = 0
      for (let box = element.parentElement; box && box !== root; box = box.parentElement) offset += box.scrollTop
      return offset
    }
    const offBy = (value: number) => value - Math.round(value / step) * step
    const onGrid = (value: number) => Math.abs(offBy(value)) <= tolerance
    const problems: GridProblem[] = []
    for (const line of lines) {
      const baseline = baselineOf(line) - rootTop + scrolled(line)
      if (!onGrid(baseline)) {
        problems.push({ kind: 'baseline', at: round(baseline), off: round(offBy(baseline)), element: name(line), text: label(line) })
      }
      const block = line.parentElement
      if (block && line.matches('[class$="--line"]')) {
        const range = document.createRange()
        range.selectNodeContents(line)
        const over = range.getBoundingClientRect().right - block.getBoundingClientRect().right
        if (over > 0.5) problems.push({ kind: 'overflow', off: round(over), element: name(block), text: label(line) })
      }
    }
    for (const box of boxes) {
      const rect = box.getBoundingClientRect()
      const boxTop = rect.top - rootTop + scrolled(box)
      if (!onGrid(boxTop)) problems.push({ kind: 'top', at: round(boxTop), off: round(offBy(boxTop)), element: name(box), text: label(box) })
      if (!onGrid(rect.height)) {
        problems.push({ kind: 'height', at: round(rect.height), off: round(offBy(rect.height)), element: name(box), text: label(box) })
      }
    }
    for (const text of stray) problems.push({ kind: 'stray', element: name(text.parentElement!), text: label(text) })
    return { root: name(root), step, lines: lines.length, boxes: boxes.length, problems }
  }

  if (options.root) {
    const { lines, grid } = options
    if (!lines || !grid) throw new Error('`root` needs `lines` and `grid` too.')
    return [...document.querySelectorAll(options.root)].map((root) => check(root, grid, [...root.querySelectorAll(lines)], [], []))
  }

  return [...document.querySelectorAll<HTMLElement>('[data-type-step]')].map((frame) => {
    const blocks = [...frame.querySelectorAll('[data-type-system]')]
    const lines: Element[] = []
    for (const block of blocks) {
      // Text the library broke is one element per line; otherwise the block starts on its first baseline.
      const own = block.querySelectorAll(':scope > [class$="--line"]')
      lines.push(...(own.length ? own : [block]))
    }
    // Layout boxes: the library's structural classes are `prefix--name`. A rule is one pixel, drawn in no room.
    const boxes = [...frame.querySelectorAll('[class*="--"], input, textarea, select')].filter((element) =>
      [...element.classList].every((item) => !/--(line|grid|divider)$/.test(item)),
    )
    // Text outside a text block: nothing trimmed it or placed it, so it is wherever CSS happened to put it.
    const stray: Text[] = []
    const walker = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const text = walker.currentNode as Text
      const parent = text.parentElement
      if (!parent || !text.data.trim() || parent.closest('[data-type-system], script, style, svg, [class$="--grid"]')) continue
      if (parent.getClientRects().length > 0) stray.push(text)
    }
    return check(frame, Number(frame.dataset.typeStep), lines, [...new Set([...blocks, ...boxes])], stray)
  })
}

/** Waits until the fonts are in and the text that was waiting for them has been laid out. */
function settle() {
  return document.fonts.ready.then(
    () => new Promise<void>((done) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => done())), 250)),
  )
}

/** Inspects the page as it is now and reports what it found. Never throws for a page that is off the grid. */
export async function checkGrid(page: PageLike, options: GridOptions = {}): Promise<GridReport> {
  await page.evaluate(settle)
  const roots: GridRoot[] = await page.evaluate(inspectGrid, options)
  return { ok: roots.length > 0 && roots.every((root) => root.problems.length === 0), roots }
}

/** A report as text, one line per problem. */
export function formatGridReport({ roots }: GridReport) {
  if (roots.length === 0) return 'Nothing to check: no <Frame> on the page.'
  const out: string[] = []
  for (const root of roots) {
    const count = root.problems.length
    out.push(`${count ? 'FAIL' : 'ok  '} ${root.root}: ${root.lines} lines and ${root.boxes} boxes on a ${root.step}px grid${count ? `, ${count} off` : ''}`)
    for (const problem of root.problems.slice(0, 25)) {
      const what =
        problem.kind === 'overflow'
          ? `runs ${problem.off}px past its block`
          : problem.kind === 'stray'
            ? 'text outside any text block'
            : `${problem.kind} at ${problem.at}px, ${problem.off}px off the grid`
      out.push(`     ${problem.kind.padEnd(8)} ${what}  <${problem.element}>  "${problem.text}"`)
    }
    if (count > 25) out.push(`     … and ${count - 25} more`)
  }
  return out.join('\n')
}

/**
 * Fails, with a list of what is off and where, unless everything on the page
 * is on the grid. A page with nothing to check fails too: a test that passes
 * because the page didn't render is worse than one that fails.
 */
export async function expectOnGrid(page: PageLike, options: GridOptions = {}) {
  const report = await checkGrid(page, options)
  if (report.roots.every((root) => root.lines === 0)) {
    throw new Error('expectOnGrid found no text to check. Is the page rendered, and inside a <Frame>?')
  }
  if (!report.ok) throw new Error(`The page is off the grid.\n${formatGridReport(report)}`)
  return report
}

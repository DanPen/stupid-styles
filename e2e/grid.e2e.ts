import { expect, test } from '@playwright/test'
import { checkGrid, expectOnGrid } from '../src/testing'

for (const view of ['mobile', 'gallery', 'readme', 'dashboard', 'pricing', 'chat']) {
  test(`${view} is on the grid`, async ({ page }) => {
    await page.goto(`/#${view}`)
    await expectOnGrid(page)
  })
}

test('the gallery stays on the grid in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 })
  await page.goto('/#gallery')
  await expectOnGrid(page)
})

for (const view of ['dashboard', 'pricing']) {
  test(`${view} stacks its columns in a narrow window, still on the grid`, async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 800 })
    await page.goto(`/#${view}`)
    await expect(page.locator('[class*="--stack"]').first()).toBeVisible()
    await expectOnGrid(page)
  })
}

test('the long list stays on the grid when scrolled', async ({ page }) => {
  await page.goto('/#gallery')
  await page.locator('[class*="--virtual"]').evaluate((list) => (list.scrollTop = 30001))
  await expect(page.getByText('Release 400', { exact: true })).toHaveCount(0)
  await expectOnGrid(page)
})

// The print page has its own flow engine, so the check is told what to look at.
test('the print page is on its grid', async ({ page }) => {
  await page.goto('/#print')
  await expectOnGrid(page, { root: '.sheet', lines: '.box', grid: 20 })
})

test.describe('the check catches what escapes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#readme')
    await expectOnGrid(page)
  })

  test('text nudged off its baseline', async ({ page }) => {
    await page.addStyleTag({ content: '.ui-body { position: relative; top: 3px; }' })
    const { ok, roots } = await checkGrid(page)
    expect(ok).toBe(false)
    expect(roots[0].problems.map((problem) => problem.kind)).toContain('baseline')
  })

  test('a box with a real border', async ({ page }) => {
    await page.addStyleTag({ content: '.card { border: 1px solid !important; }' })
    await expect(expectOnGrid(page)).rejects.toThrow(/off the grid/)
  })

  test('text outside any text block', async ({ page }) => {
    await page.locator('[class*="--section"]').evaluate((section) => section.append('loose words'))
    const { roots } = await checkGrid(page)
    expect(roots[0].problems.map((problem) => problem.kind)).toContain('stray')
  })
})

// A block of ragged text should not end on a stranded word or two. Justified text is left out:
// there, pulling a word down can open holes in the line above, which is worse.
for (const [view, width] of [['chat', 1100], ['chat', 400], ['gallery', 1100], ['gallery', 400], ['pricing', 1100], ['dashboard', 420]] as const) {
  test(`${view} at ${width}px has no stranded last lines`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`/#${view}`)
    await checkGrid(page)
    const stranded = await page.evaluate(() => {
      const found: string[] = []
      for (const block of document.querySelectorAll('[data-type-system]')) {
        const lines = [...block.querySelectorAll<HTMLElement>(':scope > [class$="--line"]')]
        if (lines.length < 2 || lines.some((line) => line.style.wordSpacing)) continue
        const range = document.createRange()
        range.selectNodeContents(lines[lines.length - 1])
        if (range.getBoundingClientRect().width < block.getBoundingClientRect().width * 0.25) found.push(lines[lines.length - 1].textContent ?? '')
      }
      return found
    })
    expect(stranded).toEqual([])
  })
}

import { expect, test } from '@playwright/test'
import { checkGrid, expectOnGrid } from '../src/testing'

for (const view of ['mobile', 'gallery', 'readme']) {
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

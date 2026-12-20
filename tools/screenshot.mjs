#!/usr/bin/env node
// Takes a screenshot of a page in a real browser, after its fonts have loaded.
//
//   node tools/screenshot.mjs <url> <file.png> [--width <px>] [--height <px>] [--full]
//
// --full captures the whole page, not just the window. Add ?grid to an example's URL to show its grid.
import { chromium } from '@playwright/test'
import { executablePath } from './launch.mjs'

const args = process.argv.slice(2)
const positional = []
const options = {}
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--full') options.full = true
  else if (args[i].startsWith('--')) options[args[i].slice(2)] = args[++i]
  else positional.push(args[i])
}
const [url, file] = positional
if (!url || !file) {
  console.log('Usage: node tools/screenshot.mjs <url> <file.png> [--width <px>] [--height <px>] [--full]')
  process.exit(2)
}

const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage({ viewport: { width: Number(options.width ?? 1280), height: Number(options.height ?? 900) } })
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  await page.screenshot({ path: file, fullPage: Boolean(options.full) })
  console.log(file)
} finally {
  await browser.close()
}

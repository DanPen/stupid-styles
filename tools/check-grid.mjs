#!/usr/bin/env node
// Checks any running page against its baseline grid, from the command line.
//
//   node tools/check-grid.mjs <url> [<url>...] [--width <px>] [--height <px>] [--json]
//   node tools/check-grid.mjs <url> --root <selector> --lines <selector> --grid <px>
//
// It is the library's own test helper (src/testing.ts) behind a CLI; see that file for what is checked.
// Exits 0 when everything is on the grid, 1 when something is off, 2 when it could not check.
import { chromium } from '@playwright/test'
import { checkGrid, formatGridReport } from '../src/testing.ts'
import { executablePath } from './launch.mjs'

const args = process.argv.slice(2)
const urls = []
const options = {}
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--json' || args[i] === '--help') options[args[i].slice(2)] = true
  else if (args[i].startsWith('--')) options[args[i].slice(2)] = args[++i]
  else urls.push(args[i])
}
if (options.help || urls.length === 0) {
  console.log('Usage: node tools/check-grid.mjs <url> [<url>...] [--root <selector> --lines <selector> --grid <px>] [--width <px>] [--height <px>] [--json]')
  process.exit(options.help ? 0 : 2)
}

const browser = await chromium.launch({ executablePath })
let status = 0
const reports = []
try {
  for (const url of urls) {
    const page = await browser.newPage({ viewport: { width: Number(options.width ?? 1280), height: Number(options.height ?? 900) } })
    try {
      await page.goto(url, { waitUntil: 'load' })
      const custom = options.root ? { root: options.root, lines: options.lines, grid: Number(options.grid) } : {}
      const report = await checkGrid(page, custom)
      reports.push({ url, ...report })
      if (!options.json) console.log(`${url}\n${formatGridReport(report).replace(/^/gm, '  ')}`)
      if (!report.ok) status = Math.max(status, report.roots.some((root) => root.lines > 0) ? 1 : 2)
    } catch (error) {
      console.error(`${url}\n  could not check: ${error.message.split('\n')[0]}`)
      status = 2
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}
if (options.json) console.log(JSON.stringify(reports, null, 2))
process.exit(status)

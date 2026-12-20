// Which browser the tools and the e2e tests drive: CHROME_PATH if set, else a Chromium already
// on this machine, else the one Playwright downloads with `npx playwright install chromium`.
import { existsSync } from 'node:fs'

const INSTALLED = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable']

export const executablePath = process.env.CHROME_PATH ?? INSTALLED.find((path) => existsSync(path))

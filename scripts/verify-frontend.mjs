import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const output = new URL('../docs/screenshots/', import.meta.url)
await mkdir(output, { recursive: true })
const executablePath = process.env.CHROME_PATH || (existsSync(chromium.executablePath()) ? chromium.executablePath() : 'C:/Program Files/Google/Chrome/Application/chrome.exe')
const browser = await chromium.launch({ executablePath, headless: true })
const routes = ['/', '/progress', '/play', '/stats', '/versions', '/versions/compare', '/review', '/settings', '/about', '/versions/transfer', '/stats/drills', '/review/analysis', '/import/chesscom', '/stats/facts', '/stats/openings', '/stats/losses', '/stats/blunders', '/versions/past', '/versions/update', '/missing-route']
const report = { screenshots: [], accessibility: [], errors: [], overflow: [] }
for (const width of [1440, 390]) {
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion, colorScheme: 'dark' })
    const page = await context.newPage()
    page.on('pageerror', error => report.errors.push({ width, reducedMotion, error: error.message }))
    for (const path of routes) {
      const base = path === '/' ? 'http://127.0.0.1:4173' : 'http://127.0.0.1:4174'
      await page.goto(base + path, { waitUntil: 'domcontentloaded' })
      await page.locator('main h1').first().waitFor()
      await page.locator('[aria-busy="true"]').waitFor({ state: 'detached' }).catch(() => {})
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(reducedMotion === 'reduce' ? 100 : 900)
      const name = `${path === '/' ? 'landing' : path.slice(1).replaceAll('/', '-')}-${width}-${reducedMotion}.png`
      await page.screenshot({ path: new URL(name, output).pathname.replace(/^\/(.:)/, '$1'), fullPage: true })
      report.screenshots.push(name)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
      if (overflow) report.overflow.push({ path, width, reducedMotion })
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      report.accessibility.push({ path, width, reducedMotion, violations: result.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })) })
    }
    // Hub and Table are distinct populated states of existing routes.
    for (const [path, name] of [['/', 'hub'], ['/stats?view=table', 'insights-table'], ['/?import=1', 'landing-demo']]) {
      await page.goto('http://127.0.0.1:4174' + path, { waitUntil: 'domcontentloaded' })
      await page.locator('main h1').first().waitFor()
      await page.waitForTimeout(1000)
      const filename = `${name}-${width}-${reducedMotion}.png`
      await page.screenshot({ path: new URL(filename, output).pathname.replace(/^\/(.:)/, '$1'), fullPage: true })
      report.screenshots.push(filename)
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      report.accessibility.push({ path, state: name, width, reducedMotion, violations: result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })) })
    }
    await writeFile(new URL('../FRONTEND_BROWSER_RESULTS.json', output), JSON.stringify(report, null, 2))
    await context.close()
    console.log(`Verified ${width}px / ${reducedMotion}`)
  }
}
await writeFile(new URL('../FRONTEND_BROWSER_RESULTS.json', output), JSON.stringify(report, null, 2))
await browser.close()
console.log(JSON.stringify({ screenshots: report.screenshots.length, axeScans: report.accessibility.length, violations: report.accessibility.reduce((n, r) => n + r.violations.length, 0), errors: report.errors, overflow: report.overflow }))

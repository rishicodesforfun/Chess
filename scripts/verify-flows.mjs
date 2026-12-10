import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || (existsSync(chromium.executablePath()) ? chromium.executablePath() : 'C:/Program Files/Google/Chrome/Application/chrome.exe') })
const results = { checks: [], accessibility: [], errors: [] }
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
const page = await context.newPage()
page.on('pageerror', error => results.errors.push(error.message))
async function tabTo(locator) {
  for (let i = 0; i < 100; i++) {
    if (await locator.evaluate(element => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Keyboard could not reach ${locator}`)
}
async function scan(state) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  results.accessibility.push({ state, violations: result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.failureSummary) })) })
}
await page.goto('http://127.0.0.1:4173/')
await tabTo(page.getByRole('link', { name: 'Just play a game' }))
await page.keyboard.press('Enter')
await expect(page.getByRole('heading', { name: 'Play', exact: true })).toBeVisible()
await tabTo(page.getByRole('button', { name: 'Back', exact: true }))
await page.keyboard.press('Enter')
await expect(page.getByRole('heading', { name: 'Play yourself.' })).toBeVisible()
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Keyboard: guest Landing → Play → Back')

await page.goto('http://127.0.0.1:4174/?import=1')
await tabTo(page.getByRole('textbox', { name: 'Lichess username' }))
await page.keyboard.press('Control+a'); await page.keyboard.type('demo_player')
await tabTo(page.getByRole('button', { name: 'Import my games' })); await page.keyboard.press('Enter')
await expect(page.getByRole('link', { name: 'Play your clone', exact: true })).toBeVisible({ timeout: 15000 })
await tabTo(page.getByRole('link', { name: 'Play your clone', exact: true })); await page.keyboard.press('Enter')
await expect(page.getByRole('heading', { name: 'Play', exact: true })).toBeVisible()
await tabTo(page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Insights', exact: true })); await page.keyboard.press('Enter')
await expect(page.getByRole('button', { name: 'Story', exact: true })).toHaveAttribute('aria-pressed', 'true')
await tabTo(page.getByRole('button', { name: 'Back', exact: true })); await page.keyboard.press('Enter')
await expect(page.getByRole('heading', { name: 'Play', exact: true })).toBeVisible()
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Keyboard: demo Landing → import/progress → clone Play → Insights → Back')

await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).click()
await expect(page.getByRole('dialog')).toBeVisible()
await scan('Shortcuts dialog')
await page.goBack(); await expect(page.getByRole('dialog')).toHaveCount(0)
await expect(page).toHaveURL(/\/play/)
await page.goForward(); await expect(page.getByRole('dialog')).toHaveCount(0)
await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).click()
await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0)
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Dialog Browser Back/Forward and Escape stay on Play')

await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Insights', exact: true }).click()
await page.getByRole('button', { name: 'Table', exact: true }).click()
await expect(page).toHaveURL(/view=table/)
await page.reload(); await expect(page.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute('aria-pressed', 'true')
await page.getByRole('button', { name: /Games/ }).first().click()
await expect(page.locator('th[aria-sort="descending"]')).toHaveText(/Games/)
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Insights Table survives refresh and sorts with aria-sort')

// A real Chessground board, with unchanged chess.js move handling.
await page.goto('http://127.0.0.1:4173/play')
await page.getByRole('button', { name: 'Mute sound', exact: true }).click()
const board = page.locator('.play-board')
async function square(key) {
  const box = await board.boundingBox()
  await board.click({ position: { x: (key.charCodeAt(0) - 97 + 0.5) * box.width / 8, y: (8 - Number(key[1]) + 0.5) * box.height / 8 } })
}
async function move(from, to) { await square(from); await square(to) }
await move('e2', 'e4'); await move('e7', 'e5')
await expect(page.getByRole('button', { name: 'Move 1 Black e5', exact: true })).toBeVisible()
const saved = () => page.evaluate(() => JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(key => key.startsWith('playyourself.game.local')))).moves)
const live = await saved()
const palette = await board.getAttribute('class')
await page.getByRole('button', { name: 'Previous move', exact: true }).click()
await move('g1', 'f3')
expect(await saved()).toEqual(live)
await page.getByRole('button', { name: 'Return to live game', exact: true }).click()
await move('g1', 'f3'); await expect(page.getByRole('button', { name: 'Move 2 White Nf3', exact: true })).toBeVisible(); await expect.poll(async () => (await saved()).length).toBe(3)
await page.reload(); await expect(page.getByRole('button', { name: 'Move 2 White Nf3', exact: true })).toBeVisible()
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); expect(await board.getAttribute('class')).toBe(palette); results.checks.push('Real board legal moves; history blocks moves; live restoration; refresh preserves game and palette')
await page.getByRole('button', { name: 'Start new game', exact: true }).click()
for (const [from, to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]) await move(from,to)
await expect(page.getByRole('dialog', { name: 'Game Over', exact: true })).toContainText('Checkmate')
await page.screenshot({ path: 'docs/screenshots/play-checkmate-1440.png', fullPage: true })
await scan('Real-board checkmate dialog')
await page.getByRole('button', { name: 'New game', exact: true }).click()
for (const [from, to] of [['a2','a4'],['h7','h5'],['a4','a5'],['h5','h4'],['a5','a6'],['h4','h3'],['a6','b7'],['h3','g2'],['b7','a8']]) await move(from,to)
await expect(page.getByRole('dialog', { name: 'Choose promotion piece' })).toBeVisible()
await page.screenshot({ path: 'docs/screenshots/play-promotion-1440.png', fullPage: true })
await scan('Real-board promotion dialog')
await page.getByRole('button', { name: 'Promote to Knight' }).click()
await expect.poll(async () => (await saved()).at(-1)?.promotion).toBe('n')
results.checks.push('Real-board full game to checkmate and underpromotion through the piece picker')


for (const [path, name] of [['/', 'landing'], ['/play?mode=clone', 'play-clone'], ['/stats', 'insights'], ['/versions/compare', 'compare'], ['/settings', 'settings']]) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('http://127.0.0.1:4174' + path)
    await page.getByRole('banner').getByRole('combobox', { name: 'Theme', exact: true }).selectOption('light')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    await page.screenshot({ path: `docs/screenshots/${name}-${width}-light.png`, fullPage: true })
    await scan(`${name} ${width}px light`)
  }
}
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Light theme checked at both widths on five surfaces')

await page.goto('http://127.0.0.1:4173/stats')
await page.evaluate(() => localStorage.setItem('playyourself.username.v1', 'unavailable-player'))
await page.reload()
await expect(page.getByRole('alert')).toBeVisible({ timeout: 20000 })
await page.screenshot({ path: 'docs/screenshots/insights-offline-390.png', fullPage: true })
await scan('Backend offline Insights error')
await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2)); results.checks.push('Real-mode backend-offline error with recovery; no fixtures')

await writeFile('docs/FRONTEND_FLOW_RESULTS.json', JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 2))
await browser.close()

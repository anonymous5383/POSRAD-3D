import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function choose(page: Page, name: string) {
  await button(page, 'Examinations').click()
  await page.locator('.catalogue button').filter({ hasText: name }).first().click()
}
test('five regional anatomy models, exposure, feedback and reference views', async ({ page }, info) => {
  test.setTimeout(240000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text())
      console.log(msg.text().slice(0, 200))
    }
  })
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  const snap = async (label: string) => {
    await page.screenshot({ path: info.outputPath(label + '.png'), animations: 'disabled' })
  }
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await button(page, 'Examinations').click()
  await snap('exams')
  await page.locator('.catalogue button').filter({ hasText: 'AP knee' }).click()
  for (const [i, name] of [
    'AP knee',
    'PA chest',
    'Lateral knee',
    'AP lumbar spine',
    'PA wrist',
  ].entries()) {
    if (i > 0) await choose(page, name)
    await expect(page.locator('.case-name h2')).toHaveText(name)
    await expect(page.locator('.pin0')).toBeAttached()
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(400)
    await snap('case' + i)
    await button(page, 'Expose').click()
    const img = page.locator('canvas[aria-label*="synthetic radiograph"]')
    await expect(img).toBeVisible({ timeout: 20000 })
    const score = await page.locator('.score-title strong').textContent()
    expect(score).not.toBe('100/100')
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await expect(img).toBeVisible()
    await snap('result' + i)
    if (i === 0) {
      await button(page, 'Distance tool').click()
      await img.click({ position: { x: 62, y: 123 }, force: true })
      await img.click({ position: { x: 120, y: 127 }, force: true })
      await expect(page.locator('.film-area text').first()).toHaveText(/mm/)
      await button(page, 'Anatomy overlay').click()
      await button(page, 'Invert image').click()
      await expect(page.locator('.film-area text')).toHaveCount(6)
      await page.getByLabel('Review image').selectOption('2')
      await expect(img).toBeVisible()
      await page.getByLabel('Review image').selectOption('-1')
      await expect(page.locator('.score-title strong')).toHaveText(score!)
    }
    await button(page, 'Back to setup').click()
  }
  await button(page, 'Exposure').click()
  await button(page, 'Edit chart').click()
  await page.locator('.bounds summary').click()
  await page.getByLabel('Centring (cm) full credit', { exact: true }).fill('1.1')
  await page.getByLabel('Chart name or version').fill('Lab test chart')
  await page.getByLabel('Tube potential (kVp)').fill('58')
  await button(page, 'Save local chart').click()
  await expect(page.getByRole('spinbutton', { name: 'Tube potential value' })).toHaveValue('58')
  await page.reload()
  await choose(page, 'PA wrist')
  await button(page, 'Exposure').click()
  await expect(page.getByRole('spinbutton', { name: 'Tube potential value' })).toHaveValue('58')
  await button(page, 'Edit chart').click()
  await page.locator('.bounds summary').click()
  await expect(page.getByLabel('Centring (cm) full credit', { exact: true })).toHaveValue('1.1')
  await button(page, 'Restore provisional chart').click()
  await expect(page.getByRole('spinbutton', { name: 'Tube potential value' })).toHaveValue('55')
  await button(page, 'Reference').click()
  await expect(page.getByRole('link', { name: /Kalondo/ })).toHaveAttribute('href', /page=135/)
  await button(page, 'Close panel').click()
  await button(page, 'Add marker').click()
  await button(page, 'R marker').click()
  await button(page, 'Exam').click()
  await button(page, 'Expose').click()
  await button(page, 'Load reference setup').click()
  await button(page, 'Prepare').click()
  for (const check of await page.getByRole('checkbox').all()) await check.check()
  await button(page, 'Expose').click()
  await expect(page.locator('.score-title strong')).toHaveText('100/100')
  await button(page, 'Show reference overlay').click()
  await button(page, 'Examinations').click()
  await button(page, 'Return to free room').click()
  await expect(button(page, 'Table')).toBeVisible()
  expect(errors).toEqual([])
})
test('compact examination controls and phone image review', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await choose(page, 'PA wrist')
  await expect(page.locator('.pin0')).toBeAttached()
  await page.waitForLoadState('networkidle')
  await page.screenshot({ path: info.outputPath('phone.png') })
  await expect(button(page, 'Prepare')).toBeVisible()
  await button(page, 'Prepare').click()
  await page.getByRole('checkbox').first().check()
  await expect(button(page, 'Expose')).toBeInViewport()
  await button(page, 'Expose').click()
  await expect(page.locator('.film-area canvas')).toBeVisible()
  await page.screenshot({ path: info.outputPath('mobilefilm.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

import { test, expect } from '@playwright/test'
test('filter, review upper-limb projections and distinguish synthetic settings', async ({
  page,
}, info) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [region, name, synthetic] of [
    ['fingers', 'Oblique index finger', true],
    ['hand', 'Fan lateral hand', false],
    ['forearm', 'Lateral forearm', false],
    ['elbow', 'Medial oblique elbow', true],
  ] as const) {
    await click('Examinations')
    await page.getByLabel('Body region').selectOption(region)
    const buttons = page.locator('.catalogue button')
    if (region === 'fingers') {
      await expect(buttons).toHaveCount(12)
      await page.getByLabel('Search views').fill('index')
      await expect(buttons).toHaveCount(3)
      await page.screenshot({ path: info.outputPath('library.png') })
    }
    await buttons.filter({ hasText: name }).click()
    await expect(page.locator('.pin0')).toBeAttached({ timeout: 25000 })
    await expect(page.locator('.case-sub')).toContainText(
      synthetic ? 'Synthetic exposure' : 'Provisional chart',
    )
    await click('Reference')
    await expect(page.locator('.textbook')).toContainText(synthetic ? 'Synthetic exposure' : 'Kalondo')
    await page.keyboard.press('Escape')
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 20000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await expect(page.locator('.film canvas')).toBeVisible()
    await page.screenshot({ path: info.outputPath(region + '.png') })
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

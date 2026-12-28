import { test, expect } from '@playwright/test'
test('Stage 5B filters, comparison pairs, sequence and two-axis shoulder projection', async ({
  page,
}, info) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  const shot = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await click('Examinations')
  await click('Stage 5B')
  await expect(entries).toHaveCount(32)
  await click('Specialist')
  await expect(entries).toHaveCount(85)
  await page.getByLabel('Search views').fill('AC joints')
  await expect(entries).toHaveCount(2)
  await entries.first().click()
  await click('Reference')
  await expect(page.locator('.series-gallery img')).toHaveCount(2)
  await shot('pair')
  await page.keyboard.press('Escape')
  await click('Examinations')
  await page.getByLabel('Search views').fill('Rafert')
  await expect(entries).toHaveCount(4)
  await entries.first().click()
  await click('Reference')
  await expect(page.locator('.series-gallery img')).toHaveCount(4)
  await page.keyboard.press('Escape')
  for (const name of ['West Point', 'Garth', 'Coyle · radial', 'AP humerus']) {
    await click('Examinations')
    await page.getByLabel('Search views').fill(name)
    await entries.first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.pin0 span')).toHaveText(
      [
        (
          {
            'West Point': 'Axilla',
            Garth: 'Shoulder joint',
            'Coyle · radial': 'Radial head',
            'AP humerus': 'Midshaft',
          } as Record<string, string>
        )[name],
      ],
      { timeout: 26000 },
    )
    await page.waitForLoadState('networkidle')
    await shot(name.split(' ')[0])
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await expect(page.locator('.film canvas')).toBeVisible()
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('final release exchanges a local assignment and report', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Help and about' }).click()
  await page.getByRole('button', { name: 'Instructor portal' }).click()
  const portal = page.getByRole('dialog', { name: 'Instructor portal' })
  await portal.getByLabel('Class name').fill('Placement A')
  await portal.getByLabel('Examination').selectOption('chest-pa')
  await portal.getByLabel('Deadline').fill('2030-05-01')
  await portal.getByRole('button', { name: 'Save assignment' }).click()
  const download = page.waitForEvent('download')
  await portal.getByRole('button', { name: 'Download assignment' }).click()
  const assignment = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(assignment.exam).toBe('chest-pa')
  await portal.getByLabel('Open assignment or report file').setInputFiles({
    name: 'report.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        assignment: assignment.id,
        learner: 'L001',
        attempts: [
          {
            id: 'a1',
            when: Date.now(),
            mode: 'Practice',
            exam: 'chest-pa',
            result: 82,
            seconds: 60,
            rows: [],
            summary: 'Practice',
          },
        ],
      }),
    ),
  })
  await expect(portal.getByText('1 submitted', { exact: false })).toContainText('Mean 82%')
  const csv = page.waitForEvent('download')
  await portal.getByRole('button', { name: 'Download progress CSV' }).click()
  expect(await readFile(await (await csv).path(), 'utf8')).toContain('"L001"')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Help and about' }).click()
  await page.getByRole('button', { name: 'Special studies' }).click()
  const special = page.getByRole('dialog', { name: 'Special studies' })
  await special.getByLabel('Study group').selectOption('Mammography')
  await special.getByLabel('Find a study').fill('Eklund')
  await expect(special.getByText('Eklund implant displacement')).toBeVisible()
})

test('offline exercise assets and abdomen references load with the network off', async ({
  page,
  context,
}) => {
  test.setTimeout(100000)
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await page.getByRole('button', { name: 'Help and about' }).click()
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Ready for offline practice' })).toBeVisible({
    timeout: 45000,
  })
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Examinations', exact: true }).click()
  await page.getByRole('button', { name: 'Stage 5M', exact: true }).click()
  await expect(page.locator('.catalogue button')).toHaveCount(4)
  await page.locator('.catalogue button').filter({ hasText: 'AP abdomen · supine' }).click()
  await page.getByRole('button', { name: 'Reference', exact: true }).click()
  const images = page.locator('.series-gallery img')
  await expect(images).toHaveCount(5)
  await expect
    .poll(async () =>
      images.evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Expose', exact: true }).click()
  await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
})

test('phone-width glossary and positioning card are reachable by labelled controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Help and about' }).click()
  await page.getByRole('button', { name: 'Glossary', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Glossary' })
  await dialog.getByLabel('Search glossary').fill('collimation')
  await expect(dialog.getByText('Restricting the X-ray field', { exact: false })).toBeVisible()
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  await dialog.getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('button', { name: 'Examinations', exact: true }).click()
  await page.getByRole('button', { name: 'Stage 5M', exact: true }).click()
  await page.locator('.catalogue button').filter({ hasText: 'AP abdomen · supine' }).click()
  await page.getByRole('button', { name: 'Reference', exact: true }).click()
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printCard = document.querySelector('.print-result h1')?.textContent ?? ''
    }
  })
  await page.getByRole('button', { name: 'Print positioning card' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-print-card', 'AP abdomen · supine')
})

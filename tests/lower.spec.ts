import { test, expect } from '@playwright/test'
test('Stage 5C toe series, simulated comparisons and lower leg review', async ({ page }, info) => {
  test.setTimeout(240000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await click('Examinations')
  await click('Stage 5C')
  await expect(entries).toHaveCount(29)
  await page.getByLabel('Body region').selectOption('toes')
  await expect(entries).toHaveCount(15)
  await page.getByLabel('Search views').fill('great toe')
  await expect(entries).toHaveCount(3)
  await entries.filter({ hasText: 'AP great toe' }).click()
  await click('Reference')
  await expect(page.locator('.series-gallery img')).toHaveCount(3)
  await page
    .locator('.series-gallery figure')
    .filter({ hasText: 'Lateral great toe' })
    .getByRole('button')
    .click()
  for (const [name, pin, special] of [
    ['Lateral great toe', 'IP joint', false],
    ['Axial calcaneus', 'Third MT base', false],
    ['AP weight-bearing feet', 'Between feet', true],
    ['AP ankle · simulated inversion', 'Ankle midpoint', true],
    ['Lateral tibia and fibula', 'Mid-leg', false],
  ] as const) {
    if (name !== 'Lateral great toe') {
      await click('Examinations')
      await entries.filter({ hasText: name }).first().click()
    }
    await expect(page.locator('.case-name h2')).toHaveText(name)
    await expect(page.locator('.pin0 span')).toHaveText([pin], { timeout: 26000 })
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)
    if (name === 'AP weight-bearing feet')
      await expect(page.locator('.case-sub')).toContainText('Bilateral')
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(pin + '.png') })
    if (name === 'Axial calcaneus') {
      const labels = await page
        .locator('.pin span')
        .evaluateAll((items) => items.map((x) => x.getBoundingClientRect().toJSON()))
      expect(labels).toHaveLength(3)
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1))
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          ).toBeTruthy()
    }
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5D knee, patellar series and femoral fields', async ({ page }, info) => {
  test.setTimeout(210000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count, special] of [
    ['Holmblad', 3, true],
    ['Merchant', 4, true],
    ['AP femur · proximal', 2, false],
    ['Cross-table lateral femur', 2, true],
  ] as const) {
    await click('Examinations')
    await click('Stage 5D')
    await expect(entries).toHaveCount(16)
    await entries.filter({ hasText: name }).first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await page.keyboard.press('Escape')
    await expect(page.locator('.pin0')).toHaveCount(1, { timeout: 25000 })
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(name + '.png') })
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5E hip, Judet, pelvis and SI projections', async ({ page }, info) => {
  test.setTimeout(210000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count, special] of [
    ['AP hip', 3, false],
    ['Judet · obturator', 2, true],
    ['Pelvic inlet', 3, true],
    ['Clements-Nakayama hip', 2, true],
    ['AP axial sacroiliac joints', 0, true],
  ] as const) {
    await click('Examinations')
    await click('Stage 5E')
    await expect(entries).toHaveCount(11)
    await entries.filter({ hasText: name }).first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await page.keyboard.press('Escape')
    await expect(page.locator('.pin0')).toHaveCount(1, { timeout: 25000 })
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(name + '.png') })
    if (name === 'AP axial sacroiliac joints') {
      const labels = await page
        .locator('.pin span')
        .evaluateAll((items) => items.map((x) => x.getBoundingClientRect().toJSON()))
      expect(labels).toHaveLength(3)
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1))
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          ).toBeTruthy()
    }
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5F cervical series, oblique markers and junction', async ({ page }, info) => {
  test.setTimeout(210000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count, special] of [
    ['Open-mouth odontoid', 3, false],
    ['LPO cervical oblique', 4, false],
    ['Lateral cervical · flexion', 3, true],
    ['Swimmer’s lateral · horizontal', 2, true],
  ] as const) {
    await click('Examinations')
    await click('Stage 5F')
    await expect(entries).toHaveCount(12)
    await entries.filter({ hasText: name }).first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)
    if (name.startsWith('LPO')) await expect(page.locator('.case-sub')).toContainText('L marker')
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await page.keyboard.press('Escape')
    await expect(page.locator('.pin0')).toHaveCount(1, { timeout: 25000 })
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(name + '.png') })
    {
      const labels = await page
        .locator('.pin span')
        .evaluateAll((items) => items.map((x) => x.getBoundingClientRect().toJSON()))
      expect(labels).toHaveLength(3)
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1))
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          ).toBeTruthy()
    }
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5G thoracic, lumbar and overlapping scoliosis fields', async ({ page }, info) => {
  test.setTimeout(210000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count, special] of [
    ['AP thoracic spine', 4, false],
    ['LPO lumbar oblique', 4, false],
    ['Lumbar flexion', 5, true],
    ['L5–S1 lateral spot', 2, false],
    ['Scoliosis PA · upper', 4, true],
    ['Scoliosis lateral · lower', 4, true],
  ] as const) {
    await click('Examinations')
    await click('Stage 5G')
    await expect(entries).toHaveCount(17)
    await entries.filter({ hasText: name }).first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)
    if (name.startsWith('LPO')) await expect(page.locator('.case-sub')).toContainText('L marker')
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await page.keyboard.press('Escape')
    await expect(page.locator('.pin0')).toHaveCount(1, { timeout: 25000 })
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(name + '.png') })
    {
      const labels = await page
        .locator('.pin span')
        .evaluateAll((items) => items.map((x) => x.getBoundingClientRect().toJSON()))
      expect(labels).toHaveLength(3)
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1))
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          ).toBeTruthy()
    }
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5H sacrum, coccyx and lateral comparison', async ({ page }, info) => {
  test.setTimeout(210000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const entries = page.locator('.catalogue button')
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count, special] of [
    ['AP axial sacrum', 5, false],
    ['AP axial coccyx', 5, true],
    ['Lateral sacrum', 5, false],
    ['Lateral coccyx', 5, true],
    ['Combined lateral', 5, true],
  ] as const) {
    await click('Examinations')
    await click('Stage 5H')
    await expect(entries).toHaveCount(5)
    await entries.filter({ hasText: name }).first().click()
    await expect(page.locator('.case-name h2')).toContainText(name)
    await expect(page.locator('.special-note')).toHaveCount(special ? 1 : 0)

    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    if (name === 'Combined lateral') {
      const quiz = page.getByRole('region', { name: 'Sacrum and coccyx comparison' })
      await quiz.getByRole('button', { name: 'Lateral coccyx' }).click()
      await expect(quiz.getByRole('status')).toContainText('excludes L5')
      await quiz.getByRole('button', { name: 'Combined lateral' }).click()
      await expect(quiz.getByRole('status')).toContainText('Correct')
    }
    await page.keyboard.press('Escape')
    await expect(page.locator('.pin0')).toHaveCount(1, { timeout: 25000 })
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: info.outputPath(name + '.png') })
    {
      const labels = await page
        .locator('.pin span')
        .evaluateAll((items) => items.map((x) => x.getBoundingClientRect().toJSON()))
      expect(labels).toHaveLength(3)
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1))
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          ).toBeTruthy()
    }
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
  expect(errors).toEqual([])
})

test('Stage 5I paediatric hip comparison omits exposure targets', async ({ page }) => {
  test.setTimeout(100000)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await click('Examinations')
  await click('Stage 5I')
  const entries = page.locator('.catalogue button')
  await expect(entries).toHaveCount(2)
  await entries.filter({ hasText: 'alignment review' }).click()
  await click('Reference')
  await expect(page.locator('.series-gallery img')).toHaveCount(2)
  await expect(page.getByRole('dialog')).not.toContainText('kVp')
  await click('Femoral shafts')
  await expect(
    page.getByRole('region', { name: 'Femoral alignment review' }).getByRole('status'),
  ).toContainText('Correct')
  await page.keyboard.press('Escape')
  await click('Expose')
  await expect(page.locator('.film canvas')).toBeVisible({ timeout: 25000 })
})

test('Stage 5J adult chest comparisons and synthetic image review', async ({ page }) => {
  test.setTimeout(120000)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await click('Examinations')
  await click('Stage 5J')
  const entries = page.locator('.catalogue button')
  await expect(entries).toHaveCount(12)
  await entries.filter({ hasText: 'Right lateral decubitus chest' }).click()
  await click('Reference')
  await expect(page.locator('.series-gallery img')).toHaveCount(3)
  await expect(page.getByRole('dialog')).toContainText('Fixed synthetic image signal')
  await page.keyboard.press('Escape')
  await click('Expose')
  await expect(page.locator('.film canvas')).toBeVisible({ timeout: 30000 })
  await page.getByLabel('Review image').selectOption('0')
  await expect(page.locator('.score-title strong')).toHaveText('100/100')
})

test('Stage 5K rib and sternum comparisons', async ({ page }) => {
  test.setTimeout(120000)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count] of [
    ['AP lower ribs', 6],
    ['Lateral sternum', 2],
  ] as const) {
    await click('Examinations')
    await click('Stage 5K')
    const entries = page.locator('.catalogue button')
    await expect(entries).toHaveCount(8)
    await entries.filter({ hasText: name }).click()
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await expect(page.getByRole('dialog')).toContainText('Fixed synthetic image signal')
    await page.keyboard.press('Escape')
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 30000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
})

test('Stage 5L skull and sinus series and image review', async ({ page }) => {
  test.setTimeout(120000)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  for (const [name, count] of [
    ['AP axial skull · Towne', 6],
    ['Waters sinuses', 4],
  ] as const) {
    await click('Examinations')
    await click('Stage 5L')
    const entries = page.locator('.catalogue button')
    await expect(entries).toHaveCount(10)
    await entries.filter({ hasText: name }).click()
    await click('Reference')
    await expect(page.locator('.series-gallery img')).toHaveCount(count)
    await expect(page.getByRole('dialog')).toContainText('Fixed synthetic image signal')
    await page.keyboard.press('Escape')
    await click('Expose')
    await expect(page.locator('.film canvas')).toBeVisible({ timeout: 30000 })
    await page.getByLabel('Review image').selectOption('0')
    await expect(page.locator('.score-title strong')).toHaveText('100/100')
    await click('Back to setup')
  }
})

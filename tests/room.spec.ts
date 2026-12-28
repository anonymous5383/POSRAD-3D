import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function nextFrame(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      ),
  )
}
test('postures, room views, equipment, graphics and keyboard navigation', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await button(page, 'Boy Teaching patient').click()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(button(page, 'Inspect X-ray tube')).toBeVisible()
  await expect(button(page, 'Inspect Wall Bucky')).toBeVisible()
  const toggle = page.getByRole('switch', { name: 'Low graphics', exact: true })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await page.waitForLoadState('networkidle')
  await nextFrame(page)
  await button(page, 'Room').click()
  await button(page, 'Standing').click()
  await nextFrame(page)
  await page.waitForLoadState('networkidle')
  const canvas = page.locator('canvas')
  const before = await canvas.screenshot()
  await button(page, 'Supine').click()
  await page.waitForLoadState('networkidle')
  await nextFrame(page)
  expect((await canvas.screenshot()).equals(before)).toBe(false)
  await button(page, 'Reverse head and feet').click()
  await button(page, 'Standing').click()
  await nextFrame(page)
  // Detect stale transformations when reusing a model across posture changes.
  expect((await canvas.screenshot()).equals(before)).toBe(true)
  await button(page, 'Seated').click()
  await page.getByRole('slider').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('slider')).toHaveValue('1')
  await button(page, 'Reset').click()
  await expect(button(page, 'Supine')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Standing').click()
  await expect(page.getByRole('slider')).toHaveValue('0')
  for (const view of ['Front', 'Back', 'Left', 'Right', 'Top', 'Tube side', 'Operator']) {
    await button(page, view).click()
    await expect(button(page, view)).toHaveAttribute('aria-pressed', 'true')
    await nextFrame(page)
  }
  await page.keyboard.press('0')
  await button(page, 'Room guide').click()
  await page.getByRole('button', { name: /01 X-ray tube/ }).click()
  await expect(page.locator('.inspect h2')).toHaveText('X-ray tube')
  await button(page, 'Next equipment').click()
  await expect(page.locator('.inspect h2')).toHaveText('X-ray table')
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  await expect(page.getByRole('complementary')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('complementary')).toBeVisible()
  await page.keyboard.press('g')
  await expect(page.getByRole('switch', { name: 'Floor grid' })).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('l')
  await expect(button(page, 'Inspect X-ray tube')).toBeHidden()
  await button(page, 'Settings').click()
  await page.getByRole('switch', { name: 'Light theme' }).click()
  await button(page, 'Close dialog').click()
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('.app')).toHaveClass(/light/)
  expect(errors).toEqual([])
})

test('pose panel links position and joint sliders to the patient', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await button(page, 'Boy Teaching patient').click()
  await expect(page.locator('canvas')).toBeVisible()
  await button(page, 'Pose').click()
  await expect(page.getByRole('heading', { name: 'Posable patient' })).toBeVisible()
  const position = page.getByRole('combobox', { name: 'Position' })
  await position.selectOption('Prone')
  await expect(position).toHaveValue('Prone')
  await page.locator('.pose-region').filter({ hasText: 'Shoulders and arms' }).locator('summary').click()
  await button(page, 'Left shoulder').click()
  const flexion = page.getByRole('slider', { name: 'Left shoulder Flexion', exact: true })
  await flexion.fill('45')
  await expect(flexion).toHaveValue('45')
  await page.getByRole('checkbox', { name: 'Mirror changes while editing' }).check()
  expect(errors).toEqual([])
})

test('compact screens keep the room and posture controls accessible', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await button(page, 'Boy Teaching patient').click()
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('canvas')).toBeVisible()
    await expect(button(page, 'Table')).toBeInViewport()
    await expect(button(page, 'Equipment')).toBeInViewport()
    await expect(button(page, 'Settings')).toBeInViewport()
    await expect(button(page, 'Zoom in')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.waitForLoadState('networkidle')
    await nextFrame(page)
    await page.screenshot({
      path: testInfo.outputPath('screen' + width + '.png'),
      animations: 'disabled',
    })
    if (width === 390) {
      await button(page, 'Collimator').click()
      const map = button(page, 'Return to alignment map')
      await expect(map).toBeInViewport()
      await expect(page.getByRole('slider', { name: 'Width', exact: true })).toBeInViewport()
      await page.screenshot({
        path: testInfo.outputPath('mobile-controls.png'),
        animations: 'disabled',
      })
      await map.click()
      await expect(button(page, 'Table')).toBeInViewport()
      await button(page, 'Tube').click()
      await map.click()
    }
  }
})

test('exam rotation and posture update the visible patient model', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByRole('button', { name: 'Boy Teaching patient' }).click()
  await page.getByRole('switch', { name: 'Low graphics', exact: true }).click()
  await button(page, 'Examinations').click()
  await page.locator('.catalogue button').filter({ hasText: 'PA chest' }).click()
  await expect(page.locator('.case-name h2')).toHaveText('PA chest')
  await page.waitForLoadState('networkidle')
  const canvas = page.locator('canvas')
  const erect = await canvas.screenshot()

  const shoulders = page.getByRole('slider', { name: 'Shoulders forward', exact: true })
  await shoulders.fill('0')
  await expect(shoulders).toHaveValue('0')
  const relaxedShoulders = await canvas.screenshot()
  expect(relaxedShoulders.equals(erect)).toBe(false)
  await shoulders.fill('100')
  const forwardShoulders = await canvas.screenshot()
  expect(forwardShoulders.equals(relaxedShoulders)).toBe(false)

  const rotation = page.getByRole('slider', { name: 'Patient rotation', exact: true })
  await rotation.fill('180')
  await expect(rotation).toHaveValue('180')
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      ),
  )
  const turned = await canvas.screenshot()
  expect(turned.equals(forwardShoulders)).toBe(false)
  expect(turned.equals(erect)).toBe(false)

  const posture = page.getByLabel('Posture plan', { exact: true })
  await posture.selectOption('Supine')
  await expect(posture).toHaveValue('Supine')
  await page.waitForLoadState('networkidle')
  const supine = await canvas.screenshot()
  expect(supine.equals(turned)).toBe(false)

  await posture.selectOption('Prone')
  await expect(posture).toHaveValue('Prone')
  await page.waitForLoadState('networkidle')
  const prone = await canvas.screenshot()
  expect(prone.equals(supine)).toBe(false)

  await posture.selectOption('Side-lying')
  await expect(posture).toHaveValue('Side-lying')
  await page.waitForLoadState('networkidle')
  const sideLying = await canvas.screenshot()
  expect(sideLying.equals(prone)).toBe(false)

  await posture.selectOption('Kneeling')
  await expect(posture).toHaveValue('Kneeling')
  await page.waitForLoadState('networkidle')
  const kneeling = await canvas.screenshot()
  expect(kneeling.equals(sideLying)).toBe(false)
  expect(errors).toEqual([])
})

test('table and wall controls drive the field, geometry, marker and inset', async ({
  page,
}, testInfo) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const click = async (name: string) => button(page, name).click()
  const entry = (label: string) => page.getByRole('spinbutton', { name: label + ' value', exact: true })
  const edit = async (name: string, v: number) => {
    await entry(name).fill(String(v))
    await entry(name).press('Enter')
  }
  const snap = async (label: string) => {
    await nextFrame(page)
    await page.screenshot({ path: testInfo.outputPath(label + '.png'), animations: 'disabled' })
  }
  await page.goto('/')
  await button(page, 'Boy Teaching patient').click()
  await expect(page.locator('canvas')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(entry('SID')).toHaveValue('120')
  await snap('table')
  await page.getByRole('switch', { name: 'Low graphics' }).click()
  await edit('Focal spot height', 175)
  await expect(entry('SID')).toHaveValue('110')
  await edit('Angulation', -10)
  await expect(page.getByText('Caudal', { exact: true })).toBeVisible()
  await edit('Angulation', 10)
  await expect(entry('SID')).toHaveValue('111.7')
  await expect(page.getByText('Field exceeds detector')).toBeVisible()
  await click('Centre ray on detector')
  await expect(page.getByText('Ray centred')).toBeVisible()
  await click('Tube eye view')
  await expect(page.locator('#tube-inset')).toBeVisible()
  await click('Collimator')
  await edit('Width', 47)
  await edit('Collimator rotation', 25)
  await snap('collimator')
  await click('Fit field inside detector')
  await expect(page.getByText('Ray centred')).toBeVisible()
  await edit('Height', 0)
  await expect(page.getByText('Shutters closed')).toBeVisible()
  await click('Fit field inside detector')
  await click('Detector')
  await page.getByLabel('Size', { exact: true }).selectOption({ label: '18 × 24 cm' })
  await page.getByLabel('Type', { exact: true }).selectOption({ label: 'CR plate' })
  await click('Landscape')
  await page.getByLabel('Grid', { exact: true }).selectOption({ label: 'Stationary' })
  await expect(page.getByText('Check for grid cut-off')).toBeVisible()
  await click('Tube')
  await click('Review grid alignment')
  await expect(page.getByText('Anti-scatter grid')).toBeInViewport()
  await click('L marker')
  await page.locator('.marker-pad svg').click({ position: { x: 88, y: 95 } })
  await expect(entry('Marker horizontal')).not.toHaveValue('0')
  await snap('marker')
  await click('Close tube view')
  await click('Wall Bucky')
  await expect(entry('SID')).toHaveValue('180')
  await edit('Wall Bucky height', 155)
  await click('Tube')
  await click('Centre ray on detector')
  await expect(entry('Focal spot height')).toHaveValue('155')
  await click('Geometry details')
  await expect(page.getByText('Detector normal')).toBeVisible()
  await edit('Object distance (OID)', 30)
  await expect(page.getByText('1.200×')).toBeVisible()
  await snap('details')
  await click('Close geometry')
  await edit('SID', 160)
  await snap('wall')
  await click('Table')
  await expect(entry('SID')).toHaveValue('111.7')
  await click('Reset')
  await expect(entry('SID')).toHaveValue('120')
  expect(errors).toEqual([])
})

test('the review build downloads the entire final teaching project', async ({ page }) => {
  test.skip(process.env.REVIEW_BUILD !== '1', 'Only the review build contains source code')
  await page.goto('/')
  await button(page, 'Help and about').click()
  const event = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download project (.zip)' }).click()
  const download = await event
  expect(download.suggestedFilename()).toBe('PosiRad-Teaching-Release.zip')
  const file = await readFile(await download.path())
  expect(file.equals(await readFile('dist/posirad-source.zip'))).toBe(true)
  const sources = unzipSync(file)
  for (const path of [
    'README.md',
    'src/data/teaching-unit.json',
    'src/utils/physics/index.ts',
    'src/scenes/EquipmentRig.tsx',
    'src/utils/imaging/render.ts',
    'src/data/positions/chest-pa.json',
    'src/assets/radiographs/knee.bin',
    'src/assets/radiographs/infantHip.bin',
    'src/data/positions/skull-towne.json',
    'src/assets/radiographs/head.bin',
    'src/assets/models/supine.glb',
  ]) {
    expect(Buffer.from(sources['posirad/' + path]).equals(await readFile(path))).toBe(true)
  }
})

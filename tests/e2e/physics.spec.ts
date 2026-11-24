import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function screenPoint(page: Page, x: number, y: number) {
  const bounds = await page.getByRole('img', { name: '模拟画布' }).boundingBox()
  if (!bounds) throw new Error('Simulation canvas is unavailable')
  return {
    x: bounds.x + (x + 0.5) * bounds.width / 512,
    y: bounds.y + (y + 0.5) * bounds.height / 288,
  }
}

function pixelAlpha(page: Page, x: number, y: number) {
  return page.getByTestId('world-pixels').evaluate((canvas: HTMLCanvasElement, point) => {
    return canvas.getContext('2d')?.getImageData(point.x, point.y, 1, 1).data[3]
  }, { x, y })
}

test.use({ viewport: { width: 1600, height: 1000 } })

test('paints a continuous stroke, reads actual material, erases, and confirms before clearing', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const count = page.getByTestId('particle-count')

  const first = await screenPoint(page, 60, 80)
  const last = await screenPoint(page, 180, 80)
  await page.mouse.move(first.x, first.y)
  await page.mouse.down()
  await page.mouse.move(last.x, last.y)
  await page.mouse.up()

  await expect(count).not.toHaveText('0')
  for (const x of [60, 90, 120, 150, 180]) {
    await expect.poll(() => pixelAlpha(page, x, 80)).toBe(255)
  }
  await expect(page.getByTestId('cell-material')).toHaveText('当前格点：沙子')

  const middle = await screenPoint(page, 120, 80)
  await page.mouse.click(middle.x, middle.y, { button: 'right' })
  await expect.poll(() => pixelAlpha(page, 120, 80)).toBe(0)
  await expect(page.getByTestId('cell-material')).toHaveText('当前格点：空气')
  await expect.poll(() => pixelAlpha(page, 60, 80)).toBe(255)

  await page.getByRole('button', { name: '清空世界' }).click()
  const dialog = page.getByRole('dialog', { name: '清空世界' })
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  await expect(count).not.toHaveText('0')
  await page.getByRole('button', { name: '清空世界' }).click()
  await dialog.getByRole('button', { name: '确认清空' }).click()
  await expect(count).toHaveText('0')
  await expect.poll(() => pixelAlpha(page, 60, 80)).toBe(0)
})

test('keeps a paused world stable, advances exactly one step, and resumes at the selected speed', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const tick = page.getByTestId('simulation-tick')
  const before = Number(await tick.textContent())
  const point = await screenPoint(page, 200, 110)
  await page.mouse.click(point.x, point.y)
  const count = await page.getByTestId('particle-count').textContent()
  await expect.poll(() => pixelAlpha(page, 200, 118)).toBe(255)
  await expect.poll(() => pixelAlpha(page, 200, 119)).toBe(0)
  await expect(page.getByTestId('tps')).toHaveText('0')

  await page.getByRole('button', { name: '单步运行' }).click()
  await expect(tick).toHaveText(String(before + 1))
  await expect.poll(() => pixelAlpha(page, 200, 119)).toBe(255)
  await expect.poll(() => pixelAlpha(page, 200, 120)).toBe(0)
  await expect(page.getByTestId('particle-count')).toHaveText(count ?? '')
  await expect(page.getByTestId('fps')).toHaveText(/^[1-9]\d*$/)
  await expect(tick).toHaveText(String(before + 1))

  await page.getByRole('combobox', { name: '模拟速度' }).selectOption('0.5')
  await page.getByRole('button', { name: '继续模拟' }).click()
  await expect.poll(async () => Number(await tick.textContent())).toBeGreaterThan(before + 1)
  await expect.poll(async () => Number(await page.getByTestId('tps').textContent())).toBeGreaterThan(0)
  await expect(page.getByTestId('particle-count')).toHaveText(count ?? '')
})

test('continues pouring while held in place and stops adding grains on release', async ({ page }) => {
  await page.goto('/')
  const count = page.getByTestId('particle-count')
  const mouse = await screenPoint(page, 190, 45)
  await page.mouse.move(mouse.x, mouse.y)
  await page.mouse.down()
  // A single radius-eight stamp contains 197 cells.
  await expect.poll(async () => Number(await count.textContent())).toBeGreaterThan(197)
  await page.mouse.up()
  const released = await count.textContent()
  const tick = page.getByTestId('simulation-tick')
  const before = Number(await tick.textContent())
  await expect.poll(async () => Number(await tick.textContent())).toBeGreaterThan(before)
  await expect(count).toHaveText(released ?? '')
})

test('drops a suspended block as one solid when stepping', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '暂停模拟' }).click()
  await page.getByRole('button', { name: '石头 Stone' }).click()
  const position = await screenPoint(page, 200, 100)
  await page.mouse.click(position.x, position.y)
  const count = await page.getByTestId('particle-count').textContent()
  await expect.poll(() => pixelAlpha(page, 200, 92)).toBe(255)
  await page.getByRole('button', { name: '单步运行' }).click()
  await expect.poll(() => pixelAlpha(page, 200, 92)).toBe(0)
  await expect.poll(() => pixelAlpha(page, 200, 109)).toBe(255)
  await expect(page.getByTestId('particle-count')).toHaveText(count ?? '')
})

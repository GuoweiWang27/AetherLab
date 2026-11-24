import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.use({ viewport: { width: 1600, height: 1000 } })

async function pointOnCanvas(page: Page, x: number, y: number) {
  const bounds = await page.getByRole('img', { name: '模拟画布' }).boundingBox()
  if (!bounds) throw new Error('Simulation canvas missing')
  return { x: bounds.x + (x + 0.5) * bounds.width / 512, y: bounds.y + (y + 0.5) * bounds.height / 288 }
}

test('shows a real offline contact reaction, its markers and event log', async ({ page, context }) => {
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const observe = page.getByRole('button', { name: '反应观察' })
  await observe.click()
  await expect(observe).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('反应类型图例')).toBeVisible()
  await expect(page.getByTestId('reaction-total')).toHaveText('0')

  await page.getByRole('button', { name: '水 Water' }).click()
  const water = await pointOnCanvas(page, 221, 270)
  await page.mouse.click(water.x, water.y)
  await page.getByRole('button', { name: '盐 Salt', exact: true }).click()
  const salt = await pointOnCanvas(page, 207, 270)
  await page.mouse.click(salt.x, salt.y)
  for (let click = 0; click < 6; click++) await page.getByRole('button', { name: '单步运行' }).click()

  await expect(page.getByTestId('reaction-total')).toHaveText(/^[1-9]\d*$/)
  await expect(page.getByText('盐的溶解').first()).toBeVisible()
  await expect.poll(() => page.getByTestId('world-pixels').evaluate((canvas: HTMLCanvasElement) => {
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data
    if (!pixels) return false
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset]! > 192 && pixels[offset + 1]! >= 145 && pixels[offset + 2]! > 240 && pixels[offset + 3]! > 225) return true
    }
    return false
  })).toBe(true)
  await page.getByRole('button', { name: '热成像' }).click()
  await expect(observe).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByLabel('热成像温度色标')).toBeVisible()
  await observe.click()
  await expect(page.getByText('盐的溶解').first()).toBeVisible()

  await page.getByRole('button', { name: '清空世界' }).click()
  await page.getByRole('button', { name: '确认清空' }).click()
  await expect(page.getByTestId('reaction-total')).toHaveText('0')
})

test('browses material and reaction entries with separate reference and game rules', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '百科', exact: true }).click()
  const book = page.getByRole('dialog', { name: '材料与反应百科' })
  const search = book.getByRole('searchbox', { name: '搜索百科' })
  await search.fill('Catalyst')
  await expect(book.getByRole('heading', { name: '催化晶体' })).toBeVisible()
  await expect(book.getByRole('heading', { name: '科学参考' })).toBeVisible()
  await expect(book.getByRole('heading', { name: '游戏规则' })).toBeVisible()
  await expect(book.getByText(/三倍/)).toBeVisible()

  await book.getByRole('button', { name: /^反应 / }).click()
  await search.fill('结晶')
  await expect(book.getByRole('heading', { name: '盐水蒸发结晶' })).toBeVisible()
  await expect(book.getByText(/112 °C/)).toBeVisible()
  await book.getByRole('button', { name: '关闭百科' }).click()
  await expect(book).toBeHidden()
})

test('uses the stirrer offline and labels dissolution accelerated by stirring', async ({ page, context }) => {
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await page.getByRole('button', { name: '暂停模拟' }).click()
  await page.getByRole('button', { name: '反应观察' }).click()
  await page.getByRole('button', { name: '水 Water' }).click()
  const water = await pointOnCanvas(page, 221, 270)
  await page.mouse.click(water.x, water.y)
  await page.getByRole('button', { name: '盐 Salt', exact: true }).click()
  const salt = await pointOnCanvas(page, 207, 270)
  await page.mouse.click(salt.x, salt.y)
  const stirrer = page.getByRole('button', { name: '搅拌棒', exact: true })
  await stirrer.click()
  await expect(stirrer).toHaveAttribute('aria-pressed', 'true')
  const tip = await pointOnCanvas(page, 214, 270)
  await page.mouse.move(tip.x, tip.y)
  await page.mouse.down()
  await page.mouse.move(water.x, water.y)
  await page.mouse.up()
  await expect(page.getByTestId('reaction-total')).toHaveText('0')
  for (let click = 0; click < 6; click++) await page.getByRole('button', { name: '单步运行' }).click()
  await expect(page.getByText('搅拌', { exact: true }).first()).toBeVisible()
  await expect(page.getByLabel('反应类型图例')).toContainText('搅拌加速')
})

test('diffuses brine across a pool and displays its real concentration offline', async ({ page, context }) => {
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await page.getByRole('button', { name: '暂停模拟' }).click()

  async function line(x: number, y: number, endX: number, endY: number) {
    const start = await pointOnCanvas(page, x, y)
    const end = await pointOnCanvas(page, endX, endY)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y)
    await page.mouse.up()
  }

  await page.getByRole('button', { name: '墙体 Wall', exact: true }).click()
  await line(194, 264, 194, 287)
  await line(256, 264, 256, 287)
  await page.getByRole('button', { name: '水 Water', exact: true }).click()
  await line(216, 284, 242, 284)
  await page.getByRole('button', { name: '盐水 Saltwater', exact: true }).click()
  await line(204, 284, 206, 284)

  const probe = await pointOnCanvas(page, 223, 286)
  await page.mouse.move(probe.x, probe.y)
  const salinity = page.getByTestId('cell-salinity')
  await expect(salinity).toHaveText('0.0%')
  const pixelColor = () => page.getByTestId('world-pixels').evaluate((canvas: HTMLCanvasElement) =>
    [...(canvas.getContext('2d')?.getImageData(223, 286, 1, 1).data ?? [])])
  const fresh = await pixelColor()
  await page.getByRole('combobox', { name: '模拟速度' }).selectOption('4')
  await page.getByRole('button', { name: '继续模拟' }).click()
  await page.mouse.move(probe.x, probe.y)
  await expect.poll(async () => Number.parseFloat((await salinity.textContent()) ?? ''), { timeout: 9000 }).toBeGreaterThan(2)
  await expect.poll(pixelColor).not.toEqual(fresh)
})

import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const atPlace = (page: Page, place: string, map = 'valley') =>
  expect.poll(() => page.getByTestId(`${map}-location`).textContent(), { intervals: [40] }).toBe(place)

async function walk(page: Page, key: 'a' | 'd', place: string, map?: string) {
  await page.keyboard.down(key)
  try {
    await atPlace(page, place, map)
  } finally {
    await page.keyboard.up(key)
  }
}

async function dragPart(page: Page, name: string, slot: string) {
  const part = button(page, name)
  await part.scrollIntoViewIfNeeded()
  const start = await part.boundingBox()
  const stageDrop = slot === 'left-half'
  const end = await (stageDrop ? page.getByTestId('device-stage') : page.locator(`[data-device-slot="${slot}"]`)).boundingBox()
  if (!start || !end) throw new Error('Missing visible device or slot')
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(end.x + end.width * (stageDrop ? 0.27 : 0.7), end.y + end.height / 2, { steps: 12 })
  await page.mouse.up()
}

test('completes the river valley story in the offline HTML and restores progress', async ({ context, page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await button(page, '探索模式').click()
  await expect(page.getByRole('img', { name: '河谷地图' })).toBeVisible()
  await button(page, '发现图鉴').click()
  await expect(page.getByText('尚未发现可记录的流程')).toBeVisible()
  await button(page, '关闭发现图鉴').click()

  await page.keyboard.press('e')
  await expect(page.getByText('去东边的盐水洼采集样本')).toBeVisible()
  await walk(page, 'd', '盐水洼')
  await page.keyboard.press('e')
  await expect(page.getByText('盐水样本 ×1')).toBeVisible()
  await page.reload()
  await expect(page.getByText('回实验站分离盐水')).toBeVisible()
  await walk(page, 'a', '河谷实验站')
  await page.keyboard.press('e')

  const station = page.getByRole('dialog', { name: '盐水分离实验' })
  await expect(station).toBeVisible()
  const stage = station.getByTestId('device-stage')
  const drawing = stage.getByRole('img', { name: '分离装置模拟画布' })
  await expect(stage.getByRole('button', { name: '加热槽插槽' })).toBeVisible()
  await expect(stage.getByRole('button', { name: '冷凝槽插槽' })).toBeVisible()
  const disconnected = await drawing.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await expect(button(page, '运行装置')).toBeDisabled()
  await button(page, '拖动加热器').click()
  await expect(button(page, '已安装加热器')).toHaveCount(0)
  await dragPart(page, '拖动加热器', 'condenser')
  await expect(station.getByText('把加热器放到「加热槽插槽」。')).toBeVisible()
  await dragPart(page, '拖动加热器', 'left-half')
  await expect(stage.getByRole('button', { name: '已安装加热器' }).locator('canvas')).toBeVisible()
  await dragPart(page, '已安装加热器', 'tray')
  await expect(button(page, '拖动加热器')).toBeVisible()
  await dragPart(page, '拖动加热器', 'heater')
  await expect(button(page, '运行装置')).toBeDisabled()
  await dragPart(page, '拖动冷凝器', 'condenser')
  await expect(stage.getByRole('button', { name: '已安装冷凝器' }).locator('canvas')).toBeVisible()
  await expect.poll(() => drawing.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(disconnected)
  await button(page, '运行装置').click()
  await expect(button(page, '收集淡水和盐')).toBeEnabled()
  expect(Number(await page.getByTestId('valley-fresh').textContent())).toBeGreaterThanOrEqual(16)
  await button(page, '收集淡水和盐').click()
  await expect(station).toBeHidden()

  await button(page, '发现图鉴').click()
  await expect(page.getByRole('heading', { name: '盐水分离' })).toBeVisible()
  await button(page, '关闭发现图鉴').click()
  await page.keyboard.press('e')
  await expect(page.getByText('沿河床前往洞穴')).toBeVisible()
  await walk(page, 'd', '洞穴入口')
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog', { name: '河谷序章已完成' })).toBeVisible()
  await button(page, '返回河谷').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '河谷序章已完成' })).toBeVisible()
  await button(page, '自由实验室').click()
  await expect(page.getByRole('img', { name: '模拟画布', exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('continues an old valley save into the cave and repairs the tracks offline', async ({ page, context }) => {
  await context.setOffline(true)
  await page.addInitScript(() => {
    if (!localStorage.getItem('aetherlab.valley.v1')) {
      localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'complete', x: 499 }))
    }
  })
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await button(page, '探索模式').click()
  await page.keyboard.press('e')
  await expect(page.getByRole('img', { name: '铜矿洞穴地图' })).toBeVisible()
  await walk(page, 'd', '铜矿脉', 'cave')
  await page.keyboard.press('e')
  await expect(page.getByText('收集熔炼用的煤')).toBeVisible()
  await page.reload()
  await expect(page.getByText('收集熔炼用的煤')).toBeVisible()
  await walk(page, 'd', '煤层', 'cave')
  await page.keyboard.press('e')
  await walk(page, 'd', '旧熔炼台', 'cave')
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog', { name: '铜矿熔炼台' })).toBeVisible()
  await expect(button(page, '开始冶炼')).toBeDisabled()
  await dragPart(page, '拖动炉体', 'furnace')
  await button(page, '拖动铸模').press('Space')
  await button(page, '冷却台插槽').press('Enter')
  await expect(button(page, '已安装铸模')).toBeVisible()
  await button(page, '开始冶炼').click()
  await expect(button(page, '收取铜件')).toBeEnabled()
  expect(Number(await page.getByTestId('smelter-cooled').textContent())).toBeGreaterThanOrEqual(16)
  await button(page, '收取铜件').click()
  await button(page, '发现图鉴').click()
  await expect(page.getByRole('heading', { name: '铜矿冶炼' })).toBeVisible()
  await button(page, '关闭发现图鉴').click()
  await walk(page, 'd', '矿车轨道', 'cave')
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog', { name: '铜矿洞穴已完成' })).toBeVisible()
  await button(page, '返回洞穴').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '铜矿洞穴已完成' })).toBeVisible()
})

test('moves with onscreen controls in the narrow layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await button(page, '探索模式').click()
  await expect(page.getByTestId('valley-location')).toHaveText('河谷实验站')
  await page.getByRole('button', { name: /检查供水终端/ }).click()
  const right = button(page, '向右移动')
  await right.hover()
  await page.mouse.down()
  try {
    await atPlace(page, '盐水洼')
  } finally {
    await page.mouse.up()
  }
  await page.getByRole('button', { name: /采集盐水/ }).click()
  await expect(page.getByText('回实验站分离盐水')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test.describe('touch devices', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('installs a separator part with a touch drag', async ({ page, context }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'process', x: 99 }))
    })
    await page.goto('/')
    await button(page, '探索模式').tap()
    await page.getByRole('button', { name: /打开分离实验台/ }).tap()
    const source = await button(page, '拖动加热器').boundingBox()
    const target = await button(page, '加热槽插槽').boundingBox()
    if (!source || !target) throw new Error('Missing visible touch targets')
    const session = await context.newCDPSession(page)
    const origin = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
    const destination = { x: target.x + target.width / 2, y: target.y + target.height / 2 }
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [origin] })
    for (let step = 1; step <= 8; step++) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
        x: origin.x + (destination.x - origin.x) * step / 8,
        y: origin.y + (destination.y - origin.y) * step / 8,
      }] })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.getByTestId('device-stage').getByRole('button', { name: '已安装加热器' })).toBeVisible()
    await expect(button(page, '运行装置')).toBeDisabled()
  })
})

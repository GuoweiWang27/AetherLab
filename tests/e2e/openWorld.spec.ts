import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('roams freely in the 2D open world offline, gathers resources, repairs a station, builds at home, and persists', async ({ context, page }) => {
  await context.setOffline(true)
  // Seed a save right next to a salt node & near a repairable math tower + foundry distribution bench
  await page.addInitScript(() => {
    if (!localStorage.getItem('aetherlab.openworld.v1')) {
      localStorage.setItem('aetherlab.openworld.v1', JSON.stringify({
        x: 1110, y: 1050,
        explored: ['11,9', '12,9', '11,10', '10,4', '20,10'],
        repaired: [], loreRead: [], harvested: [],
        inventory: { salt: 0, copper: 0, coal: 0, quartz: 0, oil: 0, crystal: 0 },
        buildings: [], wirings: {},
      }))
    }
  })

  const url = new URL('../../AetherLab.html', import.meta.url)
  url.hash = 'explore'
  await page.goto(url.href)
  await expect(page.getByRole('img', { name: '以太河谷俯视角开放世界地图' })).toBeVisible()

  // 1. Gather salt resource freely
  await expect(page.getByTestId('ow-location')).toHaveText('盐晶')
  await page.keyboard.press('e')
  await expect(page.getByText(/采集到 盐晶 ×1/)).toBeVisible()

  // 2. Open full fog map and fast travel to Linear Calibration Tower in North Math Highlands
  await page.keyboard.press('m')
  await expect(page.getByRole('img', { name: '开放世界全景迷雾地图' })).toBeVisible()
  await page.locator('.world-map-node', { hasText: '线性标定观测塔' }).click()
  await expect(page.getByRole('heading', { name: '星穹观测高地' })).toBeVisible()
  await page.keyboard.press('e')
  await page.getByLabel('斜率 k').selectOption('2.5')
  await page.getByLabel('偏移 b').selectOption('-10')
  await button(page, '记录校准结果').click()
  await expect(page.getByText(/获得 \+1 科技点/)).toBeVisible()

  // 3. Open Home Workshop and build courtyard distillation tower with gathered salt + 1 tech point
  await page.getByRole('button', { name: /自宅工坊 \(1 科技点\)/ }).click()
  await expect(page.getByRole('heading', { name: '自宅工坊与背包' })).toBeVisible()
  await page.locator('.region-card', { hasText: '庭院蒸馏塔' }).getByRole('button', { name: /建造/ }).click()
  await expect(page.getByText('已建成自宅设施 1 / 6')).toBeVisible()
  await button(page, '关闭自宅工坊').click()

  // 4. Reload preserves open-world progress and built home facility
  await page.reload()
  await expect(page.getByText(/已建自宅设施 1\/6/)).toBeVisible()

  // 5. Fast travel to Foundry drag-and-wire distribution bench and verify interactive circuit
  await page.keyboard.press('m')
  await page.locator('.world-map-node', { hasText: '稳压配电控制台' }).click()
  await page.keyboard.press('e')
  for (const name of ['12V母线', '开关', '限流电阻', '主炉温控', '冷却风机']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  async function wire(a: string, b: string) {
    await button(page, a).click()
    await button(page, b).click()
  }
  await wire('12V母线正极', '开关左端')
  await wire('开关右端', '限流电阻左端')
  await wire('限流电阻右端', '主炉温控左端')
  await wire('限流电阻右端', '冷却风机左端')
  await wire('主炉温控右端', '12V母线负极')
  await wire('冷却风机右端', '12V母线负极')
  await button(page, '合上开关').click()
  await expect(page.getByText('2.00 A')).toBeVisible()
  await button(page, '记录配电结果').click()

  // 6. Reset world from full map
  await page.keyboard.press('m')
  await button(page, '重置世界').click()
  await button(page, '确认重置').click()
  await expect(page.getByText(/已建自宅设施 0\/6/)).toBeVisible()
})

test('supports narrow viewport and returns cleanly to free sandbox', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#explore')
  await expect(page.getByRole('img', { name: '以太河谷俯视角开放世界地图' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await button(page, '自由实验室').click()
  await expect(page.getByRole('img', { name: '模拟画布', exact: true })).toBeVisible()
})

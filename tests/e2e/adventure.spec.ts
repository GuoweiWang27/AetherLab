import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const atPlace = (page: Page, place: string) =>
  expect.poll(() => page.getByTestId('valley-location').textContent(), { intervals: [40] }).toBe(place)

async function walk(page: Page, key: 'a' | 'd', place: string) {
  await page.keyboard.down(key)
  try {
    await atPlace(page, place)
  } finally {
    await page.keyboard.up(key)
  }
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
  await expect(button(page, '运行装置')).toBeDisabled()
  await button(page, '安装加热器').click()
  await expect(button(page, '运行装置')).toBeDisabled()
  await button(page, '安装冷凝器').click()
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

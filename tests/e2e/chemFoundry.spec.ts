import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function walkTestId(page: Page, testId: string, place: string, direction = 'd') {
  await page.keyboard.down(direction)
  try {
    await expect.poll(() => page.getByTestId(testId).textContent(), { intervals: [35] }).toBe(place)
  } finally {
    await page.keyboard.up(direction)
  }
}

test('completes the entire Chemistry Branch and Geothermal Foundry offline with tech points', async ({ context, page }) => {
  await context.setOffline(true)
  const url = new URL('../../AetherLab.html', import.meta.url)
  url.hash = 'explore'
  await page.goto(url.href)

  // Enter C1 Salt Wetland from World Map
  await button(page, '探索地图').click()
  await page.locator('.region-card', { hasText: '盐碱湿地' }).getByRole('button', { name: '前往' }).click()
  await expect(page.getByRole('heading', { name: '盐碱湿地' })).toBeVisible()

  // C1-1: Density separation
  await walkTestId(page, 'chem-location', '密度分层台')
  await page.keyboard.press('e')
  await button(page, '开始静置沉降').click()
  await page.getByLabel('燃料油槽抽取层').selectOption('top')
  await page.getByLabel('清盐水槽抽取层').selectOption('middle')
  await page.getByLabel('沙泥槽抽取层').selectOption('bottom')
  await button(page, '记录分离结果').click()

  // C1-2: Crystallization
  await walkTestId(page, 'chem-location', '重结晶槽')
  await page.keyboard.press('e')
  await page.getByLabel('溶解温度').selectOption('80')
  await page.getByLabel('冷却结晶温度').selectOption('10')
  await button(page, '记录结晶结果').click()

  // Enter C2 Catalyst Greenhouse
  await walkTestId(page, 'chem-location', '培育站入口')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '催化培育站' })).toBeVisible()

  // C2-1: Dilution
  await walkTestId(page, 'chem-location', '浓度配液台')
  await page.keyboard.press('e')
  await page.getByLabel('母液体积').selectOption('25')
  await page.getByLabel('纯水体积').selectOption('75')
  await button(page, '记录配液结果').click()

  // C2-2: Catalysis
  await walkTestId(page, 'chem-location', '催化反应釜')
  await page.keyboard.press('e')
  await button(page, '投入催化晶体').click()
  await page.getByLabel('反应温度').selectOption('65')
  await page.getByLabel('搅拌强度').selectOption('high')
  await button(page, '记录催化结果').click()

  // Enter C3 Titration Lab
  await walkTestId(page, 'chem-location', '滴定室入口')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '酸碱滴定室' })).toBeVisible()

  // C3-1: Titration to 24.0 mL
  await walkTestId(page, 'chem-location', '酸碱滴定台')
  await page.keyboard.press('e')
  for (let i = 0; i < 4; i++) await button(page, '+5.0 mL').click()
  for (let i = 0; i < 4; i++) await button(page, '+1.0 mL').click()
  await button(page, '记录滴定结果').click()

  // C3-2: Balancing
  await walkTestId(page, 'chem-location', '计量配平台')
  await page.keyboard.press('e')
  await page.getByLabel('O2系数', { exact: true }).selectOption('2')
  await page.getByLabel('H2O系数', { exact: true }).selectOption('2')
  await page.getByLabel('电解H2O系数', { exact: true }).selectOption('2')
  await page.getByLabel('H2系数', { exact: true }).selectOption('2')
  await button(page, '记录配平结果').click()
  await expect(page.getByRole('heading', { name: '化学与物质转化线已完成' })).toBeVisible()
  await button(page, '留在这里').click()

  // Jump to P4 Geothermal Foundry from World Map
  await button(page, '探索地图').click()
  await page.locator('.region-card', { hasText: '地热炼炉坊' }).getByRole('button', { name: '前往' }).click()
  await expect(page.getByRole('heading', { name: '地热炼炉坊' })).toBeVisible()

  // P4-1: Glass annealing
  await walkTestId(page, 'foundry-location', '玻璃退火炉')
  await page.keyboard.press('e')
  await page.getByLabel('熔融温度').selectOption('1500')
  await page.getByLabel('退火保温区').selectOption('550')
  await page.getByLabel('冷却速率').selectOption('10')
  await button(page, '记录退火结果').click()

  // P4-2: Interactive drag-and-wire power distribution (parallel + 2 ohm limiter resistor)
  await walkTestId(page, 'foundry-location', '稳压配电盘')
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

  // Earned 8 tech points across C (6) + P4 (2)
  await expect(page.getByRole('button', { name: /科技树 \(8\)/ })).toBeVisible()
})

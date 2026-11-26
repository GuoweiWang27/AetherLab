import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function walkCore(page: Page, place: string, direction = 'd') {
  await page.keyboard.down(direction)
  try {
    await expect.poll(() => page.getByTestId('core-location').textContent(), { intervals: [35] }).toBe(place)
  } finally {
    await page.keyboard.up(direction)
  }
}

test('completes the deep core chapter offline with pulse charging, archive log, achievements, and region map', async ({ context, page }) => {
  await context.setOffline(true)
  await page.addInitScript(() => {
    localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'complete', x: 499 }))
    localStorage.setItem('aetherlab.cave.v1', JSON.stringify({ active: true, stage: 'done', x: 510 }))
    localStorage.setItem('aetherlab.ruins.v1', JSON.stringify({
      active: true, x: 545, opened: true, regulated: true, sorted: true, supplied: true,
      wiring: { layout: {}, wires: [], closed: false, trip: null },
    }))
  })

  const url = new URL('../../AetherLab.html', import.meta.url)
  url.hash = 'explore'
  await page.goto(url.href)
  await expect(page.getByTestId('ruins-location')).toHaveText('深层通道')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '深层能源室' })).toBeVisible()

  await walkCore(page, '催化晶体脉')
  await page.keyboard.press('e')
  await expect(page.getByText(/采到一块高纯度催化晶体/)).toBeVisible()

  await walkCore(page, '脉冲中继台')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '定时脉冲中继台' })).toBeVisible()

  for (const name of ['电池', '开关', '核心充能器']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  async function wire(a: string, b: string) {
    await button(page, a).click()
    await button(page, b).click()
  }
  await wire('电池正极', '开关左端')
  await wire('开关右端', '核心充能器左端')
  await wire('核心充能器右端', '电池负极')
  await button(page, '合上开关').click()

  await page.getByLabel('导通步数').selectOption('30')
  await page.getByLabel('冷却间隔').selectOption('30')
  await button(page, '启动充能').click()
  await expect(button(page, '记录充能结果')).toBeEnabled({ timeout: 20000 })
  await expect(page.getByTestId('pulse-charge')).toHaveText('100.0%')
  await button(page, '记录充能结果').click()
  await expect(button(page, '关闭中继台')).toHaveCount(0)

  await walkCore(page, '以太核心柱')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '以太核心已重燃' })).toBeVisible()
  await button(page, '留在能源室').click()

  await walkCore(page, '观测日志台')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '深层能源室观测日志' })).toBeVisible()
  await button(page, '收起日志').click()

  await button(page, '发现图鉴').click()
  await expect(page.getByRole('heading', { name: '定时脉冲充能' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '旧日观测手记' })).toBeVisible()
  await page.getByRole('tab', { name: /成就 \(8\/11\)/ }).click()
  await expect(page.getByRole('heading', { name: '以太重燃' })).toBeVisible()
  await page.getByRole('tab', { name: /挑战 \(3\/4\)/ }).click()
  await expect(page.getByRole('heading', { name: '零超温充能' })).toBeVisible()
  await button(page, '关闭发现图鉴').click()

  await button(page, '探索地图').click()
  await expect(page.getByRole('heading', { name: '区域地图' })).toBeVisible()
  await page.locator('.region-card', { hasText: '河谷实验站' }).getByRole('button', { name: '前往' }).click()
  await expect(page.getByRole('heading', { name: '河谷实验站' })).toBeVisible()
})

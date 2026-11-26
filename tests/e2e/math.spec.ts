import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function walkMath(page: Page, place: string, direction = 'd') {
  await page.keyboard.down(direction)
  try {
    await expect.poll(() => page.getByTestId('math-location').textContent(), { intervals: [35] }).toBe(place)
  } finally {
    await page.keyboard.up(direction)
  }
}

test('completes the entire Math Branch offline, earns tech points, unlocks home tech, and persists across reload', async ({ context, page }) => {
  await context.setOffline(true)
  const url = new URL('../../AetherLab.html', import.meta.url)
  url.hash = 'explore'
  await page.goto(url.href)

  // Open World Map and enter M1 Observatory directly
  await button(page, '探索地图').click()
  await expect(page.getByRole('img', { name: '三线探索拓扑地图' })).toBeVisible()
  await page.locator('.region-card', { hasText: '观测塔校准台' }).getByRole('button', { name: '前往' }).click()
  await expect(page.getByRole('heading', { name: '观测塔校准台' })).toBeVisible()

  // M1-1: Linear calibration
  await walkMath(page, '线性标定台')
  await page.keyboard.press('e')
  await page.getByLabel('斜率 k').selectOption('2.5')
  await page.getByLabel('偏移 b').selectOption('-10')
  await button(page, '记录校准结果').click()
  await expect(page.getByRole('button', { name: /科技树 \(1\)/ })).toBeVisible()

  // M1-2: Harmonic wave synthesis
  await walkMath(page, '谐波合成台')
  await page.keyboard.press('e')
  await page.getByLabel('基波振幅 A1').selectOption('1.5')
  await page.getByLabel('基波频率 f1').selectOption('1')
  await page.getByLabel('谐波振幅 A2').selectOption('0.5')
  await page.getByLabel('谐波频率 f2').selectOption('3')
  await button(page, '记录谐波结果').click()
  await expect(page.getByRole('button', { name: /科技树 \(2\)/ })).toBeVisible()

  // Enter M2 Logic Relay
  await walkMath(page, '中继站入口')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '逻辑中继站' })).toBeVisible()

  // M2-1: Boolean logic gates
  await walkMath(page, '逻辑门阵列台')
  await page.keyboard.press('e')
  await page.getByLabel('第一级门 G1').selectOption('XOR')
  await page.getByLabel('第二级门 G2').selectOption('AND')
  await button(page, '记录联锁结果').click()

  // M2-2: 4-bit binary + even parity (11, 6, 13)
  await walkMath(page, '二进制编码门')
  await page.keyboard.press('e')
  // 11 = 8 + 2 + 1, P = 1
  for (const label of ['权重 8 0', '权重 2 0', '权重 1 0', '偶校验 P 0']) await button(page, label).click()
  await button(page, '提交并进入下一通道').click()
  // 6 = 4 + 2, P = 0
  for (const label of ['权重 4 0', '权重 2 0']) await button(page, label).click()
  await button(page, '提交并进入下一通道').click()
  // 13 = 8 + 4 + 1, P = 1
  for (const label of ['权重 8 0', '权重 4 0', '权重 1 0', '偶校验 P 0']) await button(page, label).click()
  await button(page, '完成最终通道').click()
  await button(page, '记录编码结果').click()

  // Enter M3 Scheduler Hub
  await walkMath(page, '中枢入口')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '递归调度中枢' })).toBeVisible()

  // M3-1: Shortest path S->B->A->D->C->T = 9
  await walkMath(page, '管网最短路沙盘')
  await page.keyboard.press('e')
  for (const edge of ['S→B (2)', 'B→A (1)', 'A→D (3)', 'D→C (1)', 'C→T (2)']) {
    await button(page, edge).click()
  }
  await button(page, '记录路径结果').click()

  // M3-2: Recurrence convergence a = 0.5, c = 50
  await walkMath(page, '递推稳态主控台')
  await page.keyboard.press('e')
  await page.getByLabel('系数 a').selectOption('0.5')
  await page.getByLabel('增量 c').selectOption('50')
  await button(page, '记录收敛结果').click()
  await expect(page.getByRole('heading', { name: '数学与逻辑控制线已完成' })).toBeVisible()
  await button(page, '打开科技树').click()

  // Unlock a tech node with earned tech points
  await expect(page.getByRole('heading', { name: '科技点与自宅实验' })).toBeVisible()
  await page.locator('.region-card', { hasText: '函数与波形标定仪' }).getByRole('button', { name: /点亮/ }).click()
  await expect(page.locator('.region-card', { hasText: '函数与波形标定仪' }).getByRole('button', { name: /去自宅实验/ })).toBeVisible()
  await button(page, '关闭科技树').click()

  // Reload preserves long-form exploration progress
  await page.reload()
  await expect(page.getByRole('heading', { name: '递归调度中枢' })).toBeVisible()

  // Manual reset from World Map clears progress back to valley
  await button(page, '探索地图').click()
  await button(page, '重置探索进度').click()
  await button(page, '确认重置').click()
  await expect(page.getByRole('heading', { name: '河谷实验站' })).toBeVisible()
})

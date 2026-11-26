import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function walk(page: Page, place: string, direction = 'd') {
  await page.keyboard.down(direction)
  try {
    await expect.poll(() => page.getByTestId('ruins-location').textContent(), { intervals: [35] }).toBe(place)
  } finally { await page.keyboard.up(direction) }
}

test('restores lighting, regulates temperature, completes transport offline and resets on reload', async ({ context, page }) => {
  await context.setOffline(true)
  await page.addInitScript(() => {
    localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'complete', x: 499 }))
    localStorage.setItem('aetherlab.cave.v1', JSON.stringify({ active: true, stage: 'done', x: 510 }))
  })
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await button(page, '探索模式').click()
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: '遗迹检修间' })).toBeVisible()
  await walk(page, '接线台')
  await page.keyboard.press('e')
  const board = page.getByTestId('circuit-board')
  await expect(board.getByRole('button')).toHaveCount(0)
  await expect(page.getByText(/依次连接电池正极/)).toHaveCount(0)
  await button(page, '提示').click()
  await expect(page.getByText(/电流需要闭合回路/)).toBeVisible()
  await button(page, '接线建议').click()
  await expect(page.getByText(/依次连接电池正极/)).toBeVisible()
  await button(page, '提示').click()

  const battery = button(page, '电池')
  const from = (await battery.boundingBox())!
  const to = (await board.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width * 0.2, to.y + to.height * 0.32, { steps: 10 })
  await page.mouse.up()
  await expect(button(page, '移动电池')).toBeVisible()
  for (const name of ['开关', '检修灯']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  async function wire(a: string, b: string) {
    await button(page, a).click()
    await button(page, b).click()
  }

  await wire('电池正极', '电池负极')
  await expect(page.getByText(/触发电流 6.00 A/)).toBeVisible()
  await button(page, '复位保护').click()
  await expect(page.getByText('过流路径仍存在，请拆线或断开开关。')).toBeVisible()
  await button(page, '拆除电池正极到电池负极的导线').click()
  await button(page, '复位保护').click()
  await wire('电池正极', '开关左端')
  await wire('开关右端', '检修灯左端')
  await wire('检修灯右端', '电池负极')
  await expect(page.getByText('0.00 W')).toBeVisible()
  await button(page, '合上开关').click()
  await expect(page.getByText('检修灯已稳定点亮。')).toBeVisible()
  await expect(page.getByText('2.75 W')).toBeVisible()
  await button(page, '断开开关').click()
  await expect(page.getByText('0.00 W')).toBeVisible()
  await button(page, '合上开关').click()
  await button(page, '关闭接线台').click()
  await walk(page, '检修门')
  await page.keyboard.press('e')
  await expect(page.getByText('检修门已打开')).toBeVisible()
  await button(page, '发现图鉴').click()
  await expect(page.getByRole('heading', { name: '闭合直流回路' })).toBeVisible()
  await button(page, '关闭发现图鉴').click()
  await page.getByRole('button', { name: /打开温控台/ }).click()
  for (const name of ['电池', '开关', '电阻加热器']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  await wire('电池正极', '开关左端')
  await wire('开关右端', '电阻加热器左端')
  await wire('电阻加热器右端', '电池负极')
  await expect(button(page, '记录恒温结果')).toBeDisabled()
  await button(page, '合上开关').click()
  await expect(button(page, '记录恒温结果')).toBeEnabled({ timeout: 12000 })
  await button(page, '记录恒温结果').click()
  await expect(page.getByRole('heading', { name: '恒温任务已完成' })).toBeVisible()
  await expect(button(page, '关闭接线台')).toHaveCount(0)
  await walk(page, '输送台', 'a')
  await page.getByRole('button', { name: /打开输送台/ }).click()
  for (const name of ['电池', '开关', '送料器', '回收器']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  await wire('电池正极', '开关左端')
  for (const device of ['送料器', '回收器']) {
    await wire('开关右端', device + '左端')
    await wire(device + '右端', '电池负极')
  }
  await page.getByLabel('停料规则').selectOption('fed')
  await button(page, '合上开关').click()
  await button(page, '运行批次').click()
  await expect(button(page, '记录回收结果')).toBeEnabled()
  await expect(page.getByTestId('transport-recovered')).toHaveText('12 粒')
  await expect(page.getByText('控制器已切断送料支路。')).toBeVisible()
  await button(page, '记录回收结果').click()
  await expect(page.getByRole('heading', { name: '定量回收已完成' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '定量回收已完成' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('aetherlab.ruins.v1'))).not.toBeNull()
})

test('runs the automatic water supply offline and stops at 18 liters', async ({ context, page }) => {
  await context.setOffline(true)
  await page.addInitScript(() => {
    localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'complete', x: 499 }))
    localStorage.setItem('aetherlab.cave.v1', JSON.stringify({ active: true, stage: 'done', x: 510 }))
    localStorage.setItem('aetherlab.ruins.v1', JSON.stringify({
      active: true, x: 151, opened: true, regulated: true, sorted: true,
      wiring: { layout: {}, wires: [], closed: false, trip: null },
    }))
  })
  const url = new URL('../../AetherLab.html', import.meta.url)
  url.hash = 'explore'
  await page.goto(url.href)
  await page.getByRole('button', { name: /打开供水台/ }).click()
  await button(page, '储水箱出口').click()
  await button(page, '目标水箱入口').click()
  await button(page, '启动供水').click()
  await expect(page.getByText('水箱直连绕过了水泵和阀门，无法启动供水。')).toBeVisible()
  await expect(button(page, '暂停供水')).toHaveCount(0)
  await expect(button(page, '拖动水泵')).toBeEnabled()
  await button(page, '拖动水泵').click()
  await expect(page.getByText('已选水泵，点画框空白处放置。')).toBeVisible()
  const stage = page.getByTestId('device-stage')
  const box = (await stage.boundingBox())!
  await stage.click({ position: { x: box.width * 0.35, y: box.height * 0.5 } })
  await expect(button(page, '移动水泵')).toBeVisible()
  await button(page, '拖动阀门').press('Space')
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  async function connect(from: string, to: string) {
    await button(page, from).click()
    await button(page, to).click()
  }
  await connect('储水箱出口', '水泵入口')
  await connect('水泵出口', '阀门入口')
  await connect('阀门出口', '目标水箱入口')
  for (const name of ['电池', '开关', '水泵电机']) {
    await button(page, name).press('Enter')
    await button(page, `放置${name}`).press('Enter')
  }
  await connect('电池正极', '开关左端')
  await connect('开关右端', '水泵电机左端')
  await connect('水泵电机右端', '电池负极')
  await page.getByLabel('液位探头').selectOption('target')
  await button(page, '合上开关').click()
  await button(page, '启动供水').click()
  await expect(page.getByText('阀门关闭，水流为零。')).toBeVisible()
  await expect(button(page, '暂停供水')).toHaveCount(0)
  await expect(page.getByTestId('water-target')).toHaveText('0.0 L')
  await button(page, '打开阀门').click()
  await button(page, '启动供水').click()
  await expect(page.getByTestId('water-target')).not.toHaveText('0.0 L')
  await button(page, '关闭阀门').click()
  await expect(button(page, '暂停供水')).toHaveCount(0)
  await button(page, '打开阀门').click()
  await button(page, '启动供水').click()
  await expect(page.getByText('液位达到设定值，水泵已自动停机。')).toBeVisible()
  await expect(page.getByTestId('water-target')).toHaveText('18.0 L')
  await expect(page.getByText('36.0 L', { exact: true })).toBeVisible()
  await expect(page.getByText('0.00 W', { exact: true })).toBeVisible()
  await button(page, '记录供水结果').click()
  await expect(page.getByRole('heading', { name: '自动供水已完成' })).toBeVisible()
})

test.describe('touch circuit board', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('places a battery and selects terminals by touch', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aetherlab.valley.v1', JSON.stringify({ stage: 'complete', x: 499 }))
      localStorage.setItem('aetherlab.cave.v1', JSON.stringify({ active: true, stage: 'done', x: 510 }))
      localStorage.setItem('aetherlab.ruins.v1', JSON.stringify({
        active: true, x: 245, opened: false, wiring: { layout: {}, wires: [], closed: false, trip: null },
      }))
    })
    await page.goto('/#explore')
    await page.getByRole('button', { name: /打开接线台/ }).tap()
    await button(page, '电池').tap()
    await button(page, '放置电池').tap()
    await expect(button(page, '移动电池')).toBeVisible()
    await expect(page.getByText('6.00 V')).toBeVisible()
    await button(page, '电池正极').tap()
    await button(page, '电池负极').tap()
    await expect(page.getByText(/触发电流 6.00 A/)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})

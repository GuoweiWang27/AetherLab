import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 })

test('filters and selects materials and preserves the selection when panels reopen', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('complementary', { name: '材料库' })
  const inspector = page.getByRole('complementary', { name: '检查器' })
  const solids = library.getByRole('button', { name: '固体 SOLIDS' })
  const stone = library.getByRole('button', { name: '石头 Stone' })
  await expect(stone).toBeVisible()
  await solids.click()
  await expect(solids).toHaveAttribute('aria-expanded', 'false')
  await expect(stone).toBeHidden()

  const search = library.getByRole('searchbox', { name: '搜索材料' })
  await search.fill('STONE')
  await expect(stone).toBeVisible()
  await stone.click()
  await expect(stone).toHaveAttribute('aria-pressed', 'true')
  await expect(inspector).toContainText('固态')
  await search.fill('无匹配')
  await expect(library.getByRole('status')).toHaveText('未找到匹配的材料。')
  await library.getByRole('button', { name: '清空搜索' }).click()

  await library.getByRole('button', { name: '收起材料库' }).click()
  await expect(library).toBeHidden()
  await page.getByRole('button', { name: '展开材料库' }).click()
  await expect(library).toBeVisible()
  await expect(solids).toHaveAttribute('aria-expanded', 'false')
  await solids.click()
  await expect(stone).toHaveAttribute('aria-pressed', 'true')

  await inspector.getByRole('button', { name: '收起检查器' }).click()
  await expect(inspector).toBeHidden()
  await page.getByRole('button', { name: '展开检查器' }).click()
  await expect(inspector).toContainText('石头')
})

test('updates keyboard tools, radius, and the high-DPI canvas pointer', async ({ page }) => {
  await page.goto('/')
  const canvas = page.getByRole('img', { name: '模拟画布' })
  const radius = page.getByRole('slider', { name: '笔刷半径' })

  await expect(page.getByTestId('fps')).toHaveText(/^[1-9]\d*$/)
  await page.keyboard.press('e')
  await expect(page.getByRole('button', { name: '橡皮' })).toHaveAttribute('aria-pressed', 'true')
  await radius.focus()
  await page.keyboard.press('ArrowRight')
  await expect(radius).toHaveValue('9')
  await page.getByRole('button', { name: '检查', exact: true }).click()
  await expect(radius).toBeDisabled()
  await page.getByRole('button', { name: '画笔', exact: true }).click()
  await expect(radius).toBeEnabled()

  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('Missing canvas bounds')
  await page.mouse.move(bounds.x + bounds.width * 128.5 / 512, bounds.y + bounds.height * 144.5 / 288)
  await expect(page.getByLabel('指针坐标')).toContainText(/X 128.*Y 144/)
  const preview = await canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext('2d')
    return {
      width: element.width,
      alpha: context?.getImageData(Math.floor(element.width * 128.5 / 512), Math.floor(element.height * 144.5 / 288), 1, 1).data[3],
    }
  })
  expect(preview.width).toBe(Math.round(bounds.width * 2))
  expect(preview.alpha).toBeGreaterThan(0)
  await page.mouse.move(0, 0)
  await expect(page.getByLabel('指针坐标')).toContainText(/X —.*Y —/)
})

test('saves view preferences and enables actions when their prerequisites are met', async ({ page }) => {
  await page.goto('/')
  const grid = page.getByRole('button', { name: '显示网格' })
  await expect(grid).toHaveAttribute('aria-pressed', 'true')
  for (const action of ['新建世界', '打开世界', '保存世界']) {
    await expect(page.getByRole('button', { name: action })).toBeEnabled()
  }
  for (const action of ['单步运行', '撤销', '重做']) {
    await expect(page.getByRole('button', { name: action })).toBeDisabled()
  }

  await grid.click()
  await expect(grid).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: '设置' }).click()
  const dialog = page.getByRole('dialog', { name: '工作台设置' })
  await expect(dialog.getByRole('switch', { name: /画布网格/ })).not.toBeChecked()
  await dialog.getByRole('switch', { name: /坐标标尺/ }).uncheck()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('axis-x')).toHaveCount(0)

  await page.reload()
  await expect(grid).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('axis-x')).toHaveCount(0)
})

test('enters and exits fullscreen when the browser permits it', async ({ page }) => {
  await page.goto('/')
  const enter = page.getByRole('button', { name: '进入全屏' })
  if (!(await page.evaluate(() => document.fullscreenEnabled))) {
    await expect(enter).toBeDisabled()
    return
  }

  await enter.click()
  const exit = page.getByRole('button', { name: '退出全屏' })
  await expect(exit).toBeVisible()
  expect(await page.evaluate(() => document.fullscreenElement?.className)).toBe('workbench')
  await exit.click()
  await expect(enter).toBeVisible()
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()
})

import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1600, height: 1000 } })

test('heats and cools real cells, renders the heatmap offline, and vaporizes water', async ({ page, context }) => {
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const canvas = page.getByRole('img', { name: '模拟画布' })
  const pixels = page.getByTestId('world-pixels')
  async function at(x: number, y: number) {
    const bounds = await canvas.boundingBox()
    if (!bounds) throw new Error('Simulation canvas missing')
    return {
      x: bounds.x + (x + 0.5) * bounds.width / 512,
      y: bounds.y + (y + 0.5) * bounds.height / 288,
    }
  }
  const initial = await at(200, 100)
  const temperature = page.getByTestId('cell-temperature')
  await page.getByRole('button', { name: '水 Water' }).click()
  await page.mouse.click(initial.x, initial.y)
  await expect(temperature).toHaveText('20.0 °C')
  const count = await page.getByTestId('particle-count').textContent()

  const thermal = page.getByRole('button', { name: '热成像' })
  await thermal.click()
  await expect(thermal).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('热成像温度色标')).toBeVisible()
  const point = await at(200, 100)
  const color = () => pixels.evaluate((element: HTMLCanvasElement) => {
    return [...(element.getContext('2d')?.getImageData(200, 100, 1, 1).data ?? [])]
  })
  await expect.poll(color).toEqual([23, 43, 61, 255])
  await page.getByRole('button', { name: '冷却', exact: true }).click()
  await page.mouse.click(point.x, point.y)
  await expect(temperature).toHaveText('-8.0 °C')
  await expect.poll(color).not.toEqual([23, 43, 61, 255])
  await page.getByRole('button', { name: '加热', exact: true }).click()
  for (let click = 0; click < 5; click++) await page.mouse.click(point.x, point.y)
  await expect(temperature).toHaveText('132.0 °C')
  await page.getByRole('button', { name: '单步运行' }).click()
  const moved = await at(200, 101)
  await page.mouse.move(moved.x, moved.y)
  await expect(page.getByTestId('cell-material')).toHaveText('当前格点：蒸汽')
  await expect(page.getByTestId('particle-count')).toHaveText(count ?? '')
  await thermal.click()
  await expect(page.getByLabel('热成像温度色标')).toBeHidden()
})

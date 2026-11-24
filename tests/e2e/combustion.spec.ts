import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1600, height: 1000 } })

test('ignites a wood log and leaves ash and smoke in the offline HTML', async ({ context, page }) => {
  await context.setOffline(true)
  await page.goto(new URL('../../AetherLab.html', import.meta.url).href)
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const canvas = page.getByRole('img', { name: '模拟画布' })
  const pixels = page.getByTestId('world-pixels')
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('Simulation canvas is unavailable')
  const at = (x: number, y: number) => ({
    x: bounds.x + (x + 0.5) * bounds.width / 512,
    y: bounds.y + (y + 0.5) * bounds.height / 288,
  })
  const search = page.getByRole('searchbox', { name: '搜索材料' })
  await search.fill('wood')
  await page.getByRole('button', { name: '木头 Wood' }).click()
  const left = at(210, 140)
  const right = at(245, 140)
  await page.mouse.move(left.x, left.y)
  await page.mouse.down()
  await page.mouse.move(right.x, right.y)
  await page.mouse.up()
  await page.mouse.move(left.x, left.y)
  await expect(page.getByTestId('cell-material')).toHaveText('当前格点：木头')

  await search.fill('fire')
  await page.getByRole('button', { name: '火焰 Fire' }).click()
  const ignite = at(224, 130)
  await page.mouse.click(ignite.x, ignite.y)
  const flamePixel = () => pixels.evaluate((element: HTMLCanvasElement) => {
    return [...(element.getContext('2d')?.getImageData(224, 130, 1, 1).data ?? [])]
  })
  await expect.poll(async () => (await flamePixel())[0]).toBeGreaterThan(230)
  const before = await flamePixel()
  for (let step = 0; step < 8; step++) await page.getByRole('button', { name: '单步运行' }).click()
  await expect.poll(flamePixel).not.toEqual(before)

  await page.getByRole('combobox', { name: '模拟速度' }).selectOption('4')
  await page.getByRole('button', { name: '继续模拟' }).click()
  await expect.poll(() => pixels.evaluate((element: HTMLCanvasElement) => {
    const data = element.getContext('2d')?.getImageData(0, 0, element.width, element.height).data
    if (!data) return false
    let smoke = false
    let ash = false
    for (let index = 0; index < data.length; index += 4) {
      smoke ||= data[index + 3] === 110
      ash ||= data[index] === 133 && data[index + 1] === 137 && data[index + 2] === 146 && data[index + 3] === 255
      if (smoke && ash) return true
    }
    return false
  })).toBe(true)
})

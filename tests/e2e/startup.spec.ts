import { expect, test } from '@playwright/test'
import packageInfo from '../../package.json' with { type: 'json' }

for (const viewport of [
  { width: 2560, height: 1440 },
  { width: 850, height: 650 },
  { width: 390, height: 844 },
]) {
  test.describe(`viewport ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport })

    test('renders the workbench without errors or horizontal overflow', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(`${message.location().url} ${message.text()}`.trim())
        }
      })

      await page.goto('/')
      await expect(page).toHaveTitle(/AetherLab/)
      await expect(page.getByRole('heading', { name: 'AetherLab 以太实验室' })).toBeVisible()
      await expect(page.getByText(`v${packageInfo.version}`, { exact: true })).toBeVisible()
      await expect(page.getByRole('img', { name: '模拟画布' })).toBeVisible()
      await expect(page.getByText('模拟运行中')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      expect(errors).toEqual([])
    })
  })
}

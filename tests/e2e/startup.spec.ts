import { expect, test } from '@playwright/test'
import packageInfo from '../../package.json' with { type: 'json' }

for (const viewport of [
  { width: 2560, height: 1440 },
  { width: 390, height: 844 },
]) {
  test.describe(`viewport ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport })

    test('renders the production startup page without errors or horizontal overflow', async ({ page }) => {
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
      await expect(page.getByText(`Phase 0 · v${packageInfo.version}`, { exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      expect(errors).toEqual([])
    })
  })
}

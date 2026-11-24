import { copyFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'
import packageInfo from '../../package.json' with { type: 'json' }

test('opens a copied HTML file with the browser offline', async ({ context, page }, testInfo) => {
  const isolatedFile = testInfo.outputPath('以太 实验室', 'AetherLab.html')
  await mkdir(dirname(isolatedFile), { recursive: true })
  await copyFile(new URL('../../AetherLab.html', import.meta.url), isolatedFile)
  await context.setOffline(true)

  const errors: string[] = []
  const externalRequests: string[] = []
  const url = pathToFileURL(isolatedFile).href
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    const target = request.url()
    if (target !== url && !target.startsWith('data:')) externalRequests.push(target)
  })

  await page.goto(url)
  await expect(page.getByRole('heading', { name: 'AetherLab 以太实验室' })).toBeVisible()
  await expect(page.getByText(`v${packageInfo.version}`, { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: '工具预览画布' })).toBeVisible()
  await page.getByRole('button', { name: '水 Water' }).click()
  await expect(page.getByRole('complementary', { name: '检查器' })).toContainText('液态')
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(17, 22, 29)')
  expect(errors).toEqual([])
  expect(externalRequests).toEqual([])
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import packageInfo from '../../package.json' with { type: 'json' }
import { App } from '../../src/app/App'

describe('workbench', () => {
  it('renders the name, version and preview status', () => {
    const page = renderToStaticMarkup(<App />)

    expect(page).toContain('<h1')
    expect(page).toContain('AetherLab')
    expect(page).toContain('以太实验室')
    expect(page).toContain(`v${packageInfo.version}`)
    expect(page).toContain('预览模式')
    expect(page).toContain('模拟待接入')
  })
})

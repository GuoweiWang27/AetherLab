import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import packageInfo from '../../package.json' with { type: 'json' }
import { App } from '../../src/app/App'

describe('startup screen', () => {
  it('identifies the project and displays the package version', () => {
    const page = renderToStaticMarkup(<App />)

    expect(page).toContain('<h1')
    expect(page).toContain('AetherLab')
    expect(page).toContain('以太实验室')
    expect(page).toContain(`Phase 0 · v${packageInfo.version}`)
  })
})

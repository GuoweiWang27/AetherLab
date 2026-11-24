import packageInfo from '../../package.json' with { type: 'json' }

export function App() {
  return (
    <main className="startup" aria-labelledby="startup-title">
      <div className="startup-content">
        <p className="startup-version">Phase 0 · v{packageInfo.version}</p>
        <h1 id="startup-title">AetherLab <span>以太实验室</span></h1>
        <p>应用已启动。模拟工作台将在后续阶段加入。</p>
      </div>
    </main>
  )
}

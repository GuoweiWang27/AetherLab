import { useEffect, useRef, useState } from 'react'
import { Activity, CircleHelp, Crosshair, Layers3 } from 'lucide-react'
import packageInfo from '../../package.json' with { type: 'json' }
import { MaterialId, materialRules } from '../engine/materials'
import type { Cell } from '../workbench/canvas'
import { CanvasPanel } from '../workbench/CanvasPanel'
import { Encyclopedia } from '../workbench/Encyclopedia'
import { Inspector } from '../workbench/Inspector'
import { MaterialLibrary } from '../workbench/MaterialLibrary'
import type { Material } from '../workbench/materials'
import { loadPreferences, savePreferences } from '../workbench/preferences'
import type { Preferences } from '../workbench/preferences'
import { SettingsDialog } from '../workbench/SettingsDialog'
import { ClearWorldDialog } from '../workbench/SimulationControls'
import { TopBar } from '../workbench/Toolbars'
import { brush, tools } from '../workbench/tools'
import type { Tool } from '../workbench/tools'
import { useSandbox } from '../workbench/useSandbox'

const defaultMaterial = materialRules[MaterialId.Sand]

export function App() {
  const [material, setMaterial] = useState<Material>(defaultMaterial)
  const [tool, setTool] = useState<Tool>('brush')
  const [radius, setRadius] = useState<number>(brush.initial)
  const [point, setPoint] = useState<Cell | null>(null)
  const [settings, setSettings] = useState(loadPreferences)
  const [materialsOpen, setMaterialsOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const shell = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const clearDialog = useRef<HTMLDialogElement>(null)
  const encyclopedia = useRef<HTMLDialogElement>(null)
  const sandbox = useSandbox()
  const { toggleRunning, metrics } = sandbox
  const cellCode = point && sandbox.world.read(point.x, point.y)
  const cellMaterial = cellCode === null ? undefined : materialRules[cellCode]
  const cellBurning = point !== null && sandbox.world.isBurning(point.x, point.y)
  const cellTemperature = point && sandbox.world.readTemperature(point.x, point.y)
  const cellSalinity = point && sandbox.world.readSalinity(point.x, point.y)
  const specialTool = tool === 'heat' || tool === 'cool' || tool === 'stir'
  const brushColor = specialTool ? { heat: '#ff9d6a', cool: '#79bfff', stir: '#5fd8ff' }[tool] : material.color

  useEffect(() => savePreferences(settings), [settings])

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      const target = event.target
      if (event.altKey || event.ctrlKey || event.metaKey || dialog.current?.open || clearDialog.current?.open || encyclopedia.current?.open) return
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
      const shortcut = event.key.toUpperCase()
      if (shortcut === tools.brush.shortcut) setTool('brush')
      if (shortcut === tools.eraser.shortcut) setTool('eraser')
      if (shortcut === tools.inspect.shortcut) setTool('inspect')
      if (shortcut === tools.heat.shortcut) setTool('heat')
      if (shortcut === tools.cool.shortcut) setTool('cool')
      if (shortcut === tools.stir.shortcut) setTool('stir')
      if (event.code === 'Space' && !(target instanceof HTMLElement && target.closest('button'))) {
        event.preventDefault()
        if (!event.repeat) toggleRunning()
      }
    }

    function fullscreenChanged() {
      setFullscreen(document.fullscreenElement === shell.current)
    }

    window.addEventListener('keydown', shortcuts)
    document.addEventListener('fullscreenchange', fullscreenChanged)
    return () => {
      window.removeEventListener('keydown', shortcuts)
      document.removeEventListener('fullscreenchange', fullscreenChanged)
    }
  }, [toggleRunning])

  async function changeFullscreen() {
    setFullscreenError(false)
    try {
      if (document.fullscreenElement === shell.current) await document.exitFullscreen()
      else await shell.current?.requestFullscreen()
    } catch {
      setFullscreenError(true)
    }
  }

  function trackPoint(next: Cell | null) {
    setPoint((current) => current?.x === next?.x && current?.y === next?.y ? current : next)
  }

  function changeSetting(key: keyof Preferences, value: boolean) {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="workbench" ref={shell}>
      <TopBar
        version={packageInfo.version}
        materialsOpen={materialsOpen}
        inspectorOpen={inspectorOpen}
        fullscreen={fullscreen}
        fullscreenAvailable={typeof document !== 'undefined' && document.fullscreenEnabled}
        onMaterials={() => setMaterialsOpen(true)}
        onInspector={() => setInspectorOpen(true)}
        onFullscreen={changeFullscreen}
        onSettings={() => dialog.current?.showModal()}
        onEncyclopedia={() => encyclopedia.current?.showModal()}
      />

      <div className="workspace">
        <div className="material-slot" hidden={!materialsOpen}>
          <MaterialLibrary material={material} onSelect={setMaterial} onClose={() => setMaterialsOpen(false)} />
        </div>
        <CanvasPanel
          worldCanvas={sandbox.canvas}
          simulation={{
            running: sandbox.running,
            speed: sandbox.speed,
            hasParticles: metrics.count > 0 || sandbox.world.hasTemperatureChanges || sandbox.world.activity.total > 0,
            onToggle: toggleRunning,
            onStep: sandbox.step,
            onSpeed: sandbox.setSpeed,
            onClear: () => clearDialog.current?.showModal(),
          }}
          activeTool={tool}
          color={brushColor}
          radius={radius}
          point={point}
          settings={settings}
          onPoint={trackPoint}
          onStroke={(from, to, erase) => sandbox.stroke(from, to, radius, erase ? MaterialId.Air : specialTool ? tool : material.code)}
          onReleaseBrush={sandbox.releaseBrush}
          onTool={setTool}
          onRadius={setRadius}
          onGrid={() => setSettings((current) => ({ ...current, grid: !current.grid }))}
          thermalView={sandbox.view === 'thermal'}
          onThermal={() => sandbox.setView((current) => current === 'thermal' ? 'material' : 'thermal')}
          reactionView={sandbox.view === 'reaction'}
          onReaction={() => {
            if (sandbox.view !== 'reaction') setInspectorOpen(true)
            sandbox.setView((current) => current === 'reaction' ? 'material' : 'reaction')
          }}
        />
        <div className="inspector-slot" hidden={!inspectorOpen}>
          <Inspector material={material} point={point} cellMaterial={cellMaterial} cellBurning={cellBurning} cellTemperature={cellTemperature} cellSalinity={cellSalinity} activity={sandbox.view === 'reaction' ? sandbox.world.activity : undefined} onClose={() => setInspectorOpen(false)} />
        </div>
      </div>

      <footer className="status-bar">
        <span className={sandbox.running ? 'simulation-running' : 'simulation-paused'}><Activity /> {sandbox.running ? '模拟运行中' : '已暂停'}</span>
        <span className="status-metrics">
          <span>粒子 <b data-testid="particle-count">{metrics.count}</b></span>
          <span><b data-testid="fps">{metrics.fps ?? '—'}</b> FPS</span>
          <span><b data-testid="tps">{sandbox.running ? metrics.tps ?? '—' : 0}</b> TPS</span>
          <span>步 <b data-testid="simulation-tick">{metrics.tick}</b></span>
        </span>
        <span><Layers3 /> {material.name} <span className="status-divider">/</span> {tools[tool].label}</span>
        <span className="status-coordinates" role="group" aria-label="指针坐标"><Crosshair /> X {point?.x ?? '—'} <span className="status-divider">·</span> Y {point?.y ?? '—'}</span>
        {fullscreenError && <span role="status" className="status-error"><CircleHelp /> 浏览器未允许全屏</span>}
      </footer>

      <SettingsDialog dialogRef={dialog} settings={settings} onSetting={changeSetting} />
      <Encyclopedia dialogRef={encyclopedia} />
      <ClearWorldDialog dialogRef={clearDialog} onClear={sandbox.clear} />
    </div>
  )
}

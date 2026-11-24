import { useEffect, useRef, useState } from 'react'
import { CircleHelp, Crosshair, Layers3, Lock } from 'lucide-react'
import packageInfo from '../../package.json' with { type: 'json' }
import type { Cell } from '../workbench/canvas'
import { CanvasPanel } from '../workbench/CanvasPanel'
import { Inspector } from '../workbench/Inspector'
import { MaterialLibrary } from '../workbench/MaterialLibrary'
import { materials } from '../workbench/materials'
import type { Material } from '../workbench/materials'
import { loadPreferences, savePreferences } from '../workbench/preferences'
import type { Preferences } from '../workbench/preferences'
import { SettingsDialog } from '../workbench/SettingsDialog'
import { PreviewStatus, TopBar } from '../workbench/Toolbars'
import { brush, tools } from '../workbench/tools'
import type { Tool } from '../workbench/tools'

const defaultMaterial = materials.find(({ id }) => id === 'sand') ?? materials[0]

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

  useEffect(() => savePreferences(settings), [settings])

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      const target = event.target
      if (event.altKey || event.ctrlKey || event.metaKey || dialog.current?.open) return
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
      const shortcut = event.key.toUpperCase()
      if (shortcut === tools.brush.shortcut) setTool('brush')
      if (shortcut === tools.eraser.shortcut) setTool('eraser')
      if (shortcut === tools.inspect.shortcut) setTool('inspect')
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
  }, [])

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
      />

      <div className="workspace">
        <div className="material-slot" hidden={!materialsOpen}>
          <MaterialLibrary material={material} onSelect={setMaterial} onClose={() => setMaterialsOpen(false)} />
        </div>
        <CanvasPanel
          activeTool={tool}
          color={material.color}
          radius={radius}
          point={point}
          settings={settings}
          onPoint={trackPoint}
          onTool={setTool}
          onRadius={setRadius}
          onGrid={() => setSettings((current) => ({ ...current, grid: !current.grid }))}
        />
        <div className="inspector-slot" hidden={!inspectorOpen}>
          <Inspector material={material} point={point} onClose={() => setInspectorOpen(false)} />
        </div>
      </div>

      <footer className="status-bar">
        <PreviewStatus />
        <span className="status-restriction"><Lock /> 模拟待接入</span>
        <span><Layers3 /> {material.name} <span className="status-divider">/</span> {tools[tool].label}</span>
        <span className="status-coordinates" role="group" aria-label="指针坐标"><Crosshair /> X {point?.x ?? '—'} <span className="status-divider">·</span> Y {point?.y ?? '—'}</span>
        {fullscreenError && <span role="status" className="status-error"><CircleHelp /> 浏览器未允许全屏</span>}
      </footer>

      <SettingsDialog dialogRef={dialog} settings={settings} onSetting={changeSetting} />
    </div>
  )
}

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Activity, CircleHelp, Crosshair, Layers3 } from 'lucide-react'
import packageInfo from '../../package.json' with { type: 'json' }
import { Adventure } from '../adventure/Adventure'
import { MaterialId, materialRules } from '../engine/materials'
import type { Scene } from '../storage/scenes'
import type { Cell } from '../workbench/canvas'
import { CanvasPanel } from '../workbench/CanvasPanel'
import { captureCanvas, download } from '../workbench/downloads'
import { copyRegion, pasteRegion, regionBetween } from '../workbench/editing'
import type { ClipboardRegion, Region } from '../workbench/editing'
import { Encyclopedia } from '../workbench/Encyclopedia'
import { ExperimentDialog } from '../workbench/ExperimentDialog'
import { Inspector } from '../workbench/Inspector'
import { MaterialLibrary } from '../workbench/MaterialLibrary'
import type { Material } from '../workbench/materials'
import { loadPreferences, savePreferences } from '../workbench/preferences'
import type { Preferences } from '../workbench/preferences'
import { SettingsDialog } from '../workbench/SettingsDialog'
import { SceneDialog } from '../workbench/SceneDialog'
import type { ScenePanel } from '../workbench/SceneDialog'
import { ClearWorldDialog } from '../workbench/SimulationControls'
import { TopBar } from '../workbench/Toolbars'
import { buildTemplate, templates } from '../workbench/templates'
import type { TemplateId } from '../workbench/templates'
import { brush, tools } from '../workbench/tools'
import type { GeometryTool, Tool } from '../workbench/tools'
import { useSandbox } from '../workbench/useSandbox'

const defaultMaterial = materialRules[MaterialId.Sand]
const untitled = '未命名实验'

export function App() {
  const [exploring, setExploring] = useState(() => typeof window !== 'undefined' && window.location.hash === '#explore')
  const [material, setMaterial] = useState<Material>(defaultMaterial)
  const [tool, setTool] = useState<Tool>('brush')
  const [radius, setRadius] = useState<number>(brush.initial)
  const [point, setPoint] = useState<Cell | null>(null)
  const [settings, setSettings] = useState(loadPreferences)
  const [materialsOpen, setMaterialsOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const [scenePanel, setScenePanel] = useState<ScenePanel | null>(null)
  const [name, setName] = useState(untitled)
  const [notes, setNotes] = useState('')
  const [created, setCreated] = useState(() => new Date().toISOString())
  const [selection, setSelection] = useState<Region | null>(null)
  const [clipboard, setClipboard] = useState<ClipboardRegion | null>(null)
  const [feedback, setFeedback] = useState('')
  const lastPoint = useRef<Cell | null>(null)
  const shell = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const clearDialog = useRef<HTMLDialogElement>(null)
  const encyclopedia = useRef<HTMLDialogElement>(null)
  const experimentDialog = useRef<HTMLDialogElement>(null)
  const sandbox = useSandbox(!exploring)
  const { toggleRunning, metrics } = sandbox
  const cellCode = point && sandbox.world.read(point.x, point.y)
  const cellMaterial = cellCode === null ? undefined : materialRules[cellCode]
  const cellBurning = point !== null && sandbox.world.isBurning(point.x, point.y)
  const cellTemperature = point && sandbox.world.readTemperature(point.x, point.y)
  const cellSalinity = point && sandbox.world.readSalinity(point.x, point.y)
  const specialTool = tool === 'heat' || tool === 'cool' || tool === 'stir'
  const brushColor = specialTool ? { heat: '#ff9d6a', cool: '#79bfff', stir: '#5fd8ff' }[tool] : material.color
  const hasWorld = metrics.count > 0 || sandbox.world.hasTemperatureChanges || sandbox.world.activity.total > 0

  useEffect(() => savePreferences(settings), [settings])

  const shortcuts = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target
    if (exploring || event.altKey || scenePanel || dialog.current?.open || clearDialog.current?.open || encyclopedia.current?.open || experimentDialog.current?.open) return
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
    const shortcut = event.key.toUpperCase()
    if (event.ctrlKey || event.metaKey) {
      switch (shortcut) {
        case 'S': setScenePanel('save'); break
        case 'O': setScenePanel('open'); break
        case 'Z': travel(event.shiftKey ? 'redo' : 'undo'); break
        case 'Y': travel('redo'); break
        case 'C':
          if (!selection || window.getSelection()?.toString()) return
          copy()
          break
        case 'V':
          if (!clipboard) return
          paste()
          break
        default: return
      }
      event.preventDefault()
      return
    }
    if (event.key === 'Escape') setSelection(null)
    const nextTool = (Object.keys(tools) as Tool[]).find((id) => tools[id].shortcut === shortcut)
    if (nextTool) setTool(nextTool)
    if (event.code === 'Space' && !(target instanceof HTMLElement && target.closest('button'))) {
      event.preventDefault()
      if (!event.repeat) toggleRunning()
    }
  })

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => shortcuts(event)
    function fullscreenChanged() {
      setFullscreen(document.fullscreenElement === shell.current)
    }

    window.addEventListener('keydown', keydown)
    document.addEventListener('fullscreenchange', fullscreenChanged)
    return () => {
      window.removeEventListener('keydown', keydown)
      document.removeEventListener('fullscreenchange', fullscreenChanged)
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(''), 3800)
    return () => window.clearTimeout(timer)
  }, [feedback])

  async function changeFullscreen() {
    setFullscreenError(false)
    try {
      if (document.fullscreenElement === shell.current) await document.exitFullscreen()
      else await shell.current?.requestFullscreen()
    } catch {
      setFullscreenError(true)
    }
  }

  function changeMode(explore: boolean) {
    const url = new URL(window.location.href)
    url.hash = explore ? 'explore' : ''
    window.history.replaceState(null, '', url)
    if (explore && document.fullscreenElement === shell.current) void document.exitFullscreen().catch(() => {})
    setExploring(explore)
  }

  function trackPoint(next: Cell | null) {
    if (next) lastPoint.current = next
    setPoint((current) => current?.x === next?.x && current?.y === next?.y ? current : next)
  }

  function geometry(kind: GeometryTool, from: Cell, to: Cell) {
    if (kind === 'select') {
      setSelection(regionBetween(from, to))
      return
    }
    sandbox.edit((world) => {
      const paint = (a: Cell, b: Cell) => world.stroke(a, b, radius, material.code)
      if (kind === 'line') paint(from, to)
      else {
        const topRight = { x: to.x, y: from.y }
        const bottomLeft = { x: from.x, y: to.y }
        paint(from, topRight)
        paint(topRight, to)
        paint(to, bottomLeft)
        paint(bottomLeft, from)
      }
    })
  }

  function copy() {
    if (!selection) return
    setClipboard(copyRegion(sandbox.world, selection))
    setFeedback(`已复制 ${selection.width} × ${selection.height} 格`)
  }

  function paste() {
    if (!clipboard) return
    const origin = lastPoint.current ?? { x: 0, y: 0 }
    sandbox.edit((world) => pasteRegion(world, origin, clipboard))
    setSelection({
      left: origin.x, top: origin.y,
      width: Math.min(clipboard.width, sandbox.world.width - origin.x),
      height: Math.min(clipboard.height, sandbox.world.height - origin.y),
    })
    setFeedback(`已粘贴到 X ${origin.x} · Y ${origin.y}`)
  }

  function travel(direction: 'undo' | 'redo') {
    if (direction === 'undo' ? !sandbox.history.canUndo : !sandbox.history.canRedo) return
    sandbox.travel(direction)
    setSelection(null)
  }

  function applyMetadata(scene: Pick<Scene, 'name' | 'notes' | 'created'>) {
    setName(scene.name)
    setNotes(scene.notes)
    setCreated(scene.created)
  }

  function switchWorld(scene?: Scene, template?: TemplateId) {
    if ((hasWorld || notes || sandbox.samples.length) && !window.confirm('替换当前实验？请先保存需要保留的内容。')) return false
    sandbox.replace(scene, template ? (world) => buildTemplate(world, template) : undefined)
    applyMetadata(scene ?? { name: templates.find(({ id }) => id === template)?.label ?? untitled, notes: '', created: new Date().toISOString() })
    setSelection(null)
    setPoint(null)
    lastPoint.current = null
    return true
  }

  function createScene(title: string, memo: string): Scene {
    return {
      name: title, notes: memo, created, updated: new Date().toISOString(),
      settings: { speed: sandbox.speed, view: sandbox.view, running: sandbox.running },
      world: sandbox.world.snapshot(), samples: sandbox.samples,
    }
  }

  async function screenshot() {
    const canvas = sandbox.canvas.current
    if (!canvas) return
    try {
      download(await captureCanvas(canvas), name + '.png')
      setFeedback('已下载画布截图')
    } catch {
      setFeedback('截图生成失败')
    }
  }

  function changeSetting(key: keyof Preferences, value: boolean) {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  return (
    <>
    <div className="workbench" ref={shell} hidden={exploring}>
      <TopBar
        version={packageInfo.version}
        worldName={name}
        canUndo={sandbox.history.canUndo}
        canRedo={sandbox.history.canRedo}
        onNew={() => setScenePanel('new')}
        onOpen={() => setScenePanel('open')}
        onSave={() => setScenePanel('save')}
        onUndo={() => travel('undo')}
        onRedo={() => travel('redo')}
        onCapture={() => void screenshot()}
        onExperiment={() => experimentDialog.current?.showModal()}
        onExplore={() => changeMode(true)}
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
            hasParticles: hasWorld,
            onToggle: toggleRunning,
            onStep: sandbox.step,
            onSpeed: sandbox.setSpeed,
            onClear: () => clearDialog.current?.showModal(),
          }}
          activeTool={tool}
          color={brushColor}
          radius={radius}
          point={point}
          selection={selection}
          onGeometry={geometry}
          canPaste={clipboard !== null}
          onCopy={copy}
          onPaste={paste}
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
        {feedback && <span role="status">{feedback}</span>}
      </footer>

      <SettingsDialog dialogRef={dialog} settings={settings} onSetting={changeSetting} />
      <Encyclopedia dialogRef={encyclopedia} />
      <ClearWorldDialog dialogRef={clearDialog} onClear={() => { sandbox.clear(); setSelection(null) }} />
      <ExperimentDialog dialogRef={experimentDialog} samples={sandbox.samples} recording={sandbox.recording} onToggle={sandbox.toggleRecording} notes={notes} onNotes={setNotes} />
      {scenePanel && <SceneDialog key={scenePanel} mode={scenePanel} name={name} notes={notes} create={createScene} onLoaded={switchWorld} onNew={(template) => switchWorld(undefined, template)} onSaved={applyMetadata} onClose={() => setScenePanel(null)} />}
    </div>
    {exploring && <Adventure onLab={() => changeMode(false)} />}
    </>
  )
}

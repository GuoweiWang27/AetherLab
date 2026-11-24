import {
  BookOpen, Camera, ChartNoAxesCombined, ChevronRight, ClipboardPaste, Compass, Copy, FilePlus2, FolderOpen,
  Maximize, Minimize, PanelLeftOpen, PanelRightOpen, Redo2, Save, Settings2, Undo2,
} from 'lucide-react'
import { brush, tools } from './tools'
import type { Tool } from './tools'

interface TopBarProps {
  version: string
  worldName: string
  canUndo: boolean
  canRedo: boolean
  onNew: () => void
  onOpen: () => void
  onSave: () => void
  onUndo: () => void
  onRedo: () => void
  onCapture: () => void
  onExperiment: () => void
  onExplore: () => void
  materialsOpen: boolean
  inspectorOpen: boolean
  fullscreen: boolean
  fullscreenAvailable: boolean
  onMaterials: () => void
  onInspector: () => void
  onFullscreen: () => void
  onSettings: () => void
  onEncyclopedia: () => void
}

export function TopBar(props: TopBarProps) {
  const FullscreenIcon = props.fullscreen ? Minimize : Maximize
  const fullscreenLabel = props.fullscreen ? '退出全屏' : '进入全屏'

  return (
    <header className="top-bar">
      <div className="brand">
        <span className="brand-icon" aria-hidden="true"><span className="brand-glyph"><span /></span></span>
        <div className="brand-name">
          <h1>AetherLab <span>以太实验室</span></h1>
          <span className="brand-version">v{props.version}</span>
        </div>
      </div>

      <div className="document-name" title={props.worldName}><ChevronRight aria-hidden="true" /><span>{props.worldName}</span></div>

      <div className="project-actions" aria-label="实验操作">
        <div className="action-group">
          <button type="button" className="icon-button" aria-label="新建世界" title="新建世界" onClick={props.onNew}><FilePlus2 /></button>
          <button type="button" className="icon-button" aria-label="打开世界" title="打开世界" onClick={props.onOpen}><FolderOpen /></button>
          <button type="button" className="icon-button" aria-label="保存世界" title="保存世界" onClick={props.onSave}><Save /></button>
        </div>
        <div className="action-group">
          <button type="button" className="icon-button" aria-label="撤销" title="撤销" onClick={props.onUndo} disabled={!props.canUndo}><Undo2 /></button>
          <button type="button" className="icon-button" aria-label="重做" title="重做" onClick={props.onRedo} disabled={!props.canRedo}><Redo2 /></button>
        </div>
        <div className="action-group">
          <button type="button" className="icon-button" aria-label="截图" title="下载画布截图" onClick={props.onCapture}><Camera /></button>
          <button type="button" className="icon-button" aria-label="实验记录" title="实验记录" onClick={props.onExperiment}><ChartNoAxesCombined /></button>
        </div>
      </div>

      <div className="top-controls">
        <button type="button" className="explore-entry" onClick={props.onExplore}><Compass /> 探索模式</button>
        {!props.materialsOpen && (
          <button type="button" className="icon-button" aria-label="展开材料库" aria-controls="materials-panel" aria-expanded={false} title="展开材料库" onClick={props.onMaterials}>
            <PanelLeftOpen />
          </button>
        )}
        {!props.inspectorOpen && (
          <button type="button" className="icon-button" aria-label="展开检查器" aria-controls="inspector-panel" aria-expanded={false} title="展开检查器" onClick={props.onInspector}>
            <PanelRightOpen />
          </button>
        )}
        <button type="button" className="icon-button" aria-label="百科" title="材料与反应百科" onClick={props.onEncyclopedia}><BookOpen /></button>
        <button type="button" className="icon-button" aria-label="设置" title="设置" onClick={props.onSettings}><Settings2 /></button>
        <button type="button" className="icon-button fullscreen-button" disabled={!props.fullscreenAvailable} aria-label={fullscreenLabel} title={fullscreenLabel} onClick={props.onFullscreen}>
          <FullscreenIcon />
        </button>
      </div>
    </header>
  )
}

interface ToolBarProps {
  activeTool: Tool
  radius: number
  onTool: (tool: Tool) => void
  onRadius: (value: number) => void
  canCopy: boolean
  canPaste: boolean
  onCopy: () => void
  onPaste: () => void
}

export function ToolBar({ activeTool, radius, onTool, onRadius, canCopy, canPaste, onCopy, onPaste }: ToolBarProps) {
  return (
    <div className="tool-bar">
      <div className="tool-options" role="group" aria-label="画布工具">
        {(Object.entries(tools) as [Tool, typeof tools[Tool]][]).map(([id, { label, shortcut, icon: Icon }]) => (
          <button
            key={id}
            type="button"
            className="tool-button"
            title={`${label} (${shortcut})`}
            aria-pressed={activeTool === id}
            aria-keyshortcuts={shortcut}
            onClick={() => onTool(id)}
          >
            <Icon /> <span>{label}</span><kbd aria-hidden="true">{shortcut}</kbd>
          </button>
        ))}
        <button type="button" className="icon-button" aria-label="复制选区" title="复制选区" disabled={!canCopy} onClick={onCopy}><Copy /></button>
        <button type="button" className="icon-button" aria-label="粘贴选区" title="粘贴到画布的最后指针位置" disabled={!canPaste} onClick={onPaste}><ClipboardPaste /></button>
      </div>

      <div className="brush-control">
        <label htmlFor="brush-radius">笔刷半径</label>
        <input
          type="range"
          id="brush-radius"
          min={brush.min}
          max={brush.max}
          value={radius}
          onChange={(event) => onRadius(event.target.valueAsNumber)}
          aria-valuetext={`${radius} 格`}
          disabled={activeTool === 'inspect' || activeTool === 'select'}
        />
        <output htmlFor="brush-radius">{radius} <span>格</span></output>
      </div>
    </div>
  )
}

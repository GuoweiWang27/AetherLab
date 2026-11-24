import {
  Activity, ChevronRight, FilePlus2, FolderOpen, Maximize, Minimize, PanelLeftOpen,
  PanelRightOpen, Play, Redo2, Save, Settings2, StepForward, Undo2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { brush, tools } from './tools'
import type { Tool } from './tools'

interface TopBarProps {
  version: string
  materialsOpen: boolean
  inspectorOpen: boolean
  fullscreen: boolean
  fullscreenAvailable: boolean
  onMaterials: () => void
  onInspector: () => void
  onFullscreen: () => void
  onSettings: () => void
}

const pendingActions = [
  [
    { label: '新建世界', icon: FilePlus2 },
    { label: '打开世界', icon: FolderOpen },
    { label: '保存世界', icon: Save },
  ],
  [{ label: '撤销', icon: Undo2 }, { label: '重做', icon: Redo2 }],
  [{ label: '运行模拟', icon: Play }, { label: '单步运行', icon: StepForward }],
] satisfies readonly (readonly { label: string; icon: LucideIcon }[])[]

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

      <div className="document-name"><ChevronRight aria-hidden="true" /><span>未命名实验</span></div>

      <div className="project-actions" aria-label="实验操作">
        {pendingActions.map((group) => (
          <div className="action-group" key={group[0]?.label}>
            {group.map(({ label, icon: Icon }) => (
              <span key={label} title={`${label} · 尚未实现`}>
                <button type="button" className="icon-button" aria-label={label} disabled><Icon /></button>
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="top-controls">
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
}

export function ToolBar({ activeTool, radius, onTool, onRadius }: ToolBarProps) {
  return (
    <div className="tool-bar">
      <div className="tool-options" role="group" aria-label="预览工具">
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
          disabled={activeTool === 'inspect'}
        />
        <output htmlFor="brush-radius">{radius} <span>格</span></output>
      </div>
    </div>
  )
}

export function PreviewStatus() {
  return <span className="preview-status"><Activity /> 预览模式</span>
}

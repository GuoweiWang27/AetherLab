import { useEffect, useRef } from 'react'
import type { PointerEvent, RefObject } from 'react'
import { Crosshair, Grid3X3, Scan, Thermometer, Waypoints } from 'lucide-react'
import { reactionLegend } from '../engine/reactionCatalog'
import { thermalStops } from '../rendering/thermalPalette'
import { toCell, worldSize } from './canvas'
import type { Cell } from './canvas'
import type { Preferences } from './preferences'
import { SimulationControls } from './SimulationControls'
import type { SimulationControlsProps } from './SimulationControls'
import { ToolBar } from './Toolbars'
import type { Tool } from './tools'

interface CanvasPanelProps {
  worldCanvas: RefObject<HTMLCanvasElement | null>
  simulation: SimulationControlsProps
  activeTool: Tool
  color: string
  radius: number
  point: Cell | null
  settings: Preferences
  onPoint: (point: Cell | null) => void
  onStroke: (from: Cell, to: Cell, erase: boolean) => void
  onReleaseBrush: () => void
  onTool: (tool: Tool) => void
  onRadius: (radius: number) => void
  onGrid: () => void
  thermalView: boolean
  onThermal: () => void
  reactionView: boolean
  onReaction: () => void
}

const axisX = [0, 128, 256, 384, worldSize.width - 1]
const axisY = [0, 72, 144, 216, worldSize.height - 1]

function CanvasTools({ activeTool, color, radius, point, onPoint, onStroke, onReleaseBrush }: Pick<
  CanvasPanelProps, 'activeTool' | 'color' | 'radius' | 'point' | 'onPoint' | 'onStroke' | 'onReleaseBrush'
>) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<() => void>(() => {})
  const strokeRef = useRef<{ id: number; last: Cell | null; erase: boolean } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    drawRef.current = () => {
      context.setTransform(canvas.width / worldSize.width, 0, 0, canvas.height / worldSize.height, 0, 0)
      context.clearRect(0, 0, worldSize.width, worldSize.height)
      if (!point) return

      const x = point.x + 0.5
      const y = point.y + 0.5
      context.lineWidth = 0.85
      context.setLineDash([])
      const paint = activeTool !== 'eraser' && activeTool !== 'inspect'
      context.strokeStyle = paint ? color : '#b7d9df'

      if (activeTool === 'inspect') {
        context.strokeRect(point.x, point.y, 1, 1)
      } else {
        if (activeTool === 'eraser') context.setLineDash([2, 1.5])
        context.beginPath()
        context.arc(x, y, radius, 0, 2 * Math.PI)
        if (paint) {
          context.fillStyle = color
          context.globalAlpha = 0.16
          context.fill()
          context.globalAlpha = 1
        }
        context.stroke()
      }

      context.setLineDash([])
      if (activeTool === 'stir') {
        const length = Math.max(9, radius)
        context.lineWidth = 1.5
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(x + length, y - length)
        context.stroke()
        context.lineCap = 'butt'
        context.lineWidth = 0.85
      }
      context.beginPath()
      context.moveTo(x - 2, y)
      context.lineTo(x + 2, y)
      context.moveTo(x, y - 2)
      context.lineTo(x, y + 2)
      context.stroke()
    }
    drawRef.current()
  }, [point, activeTool, color, radius])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    function resize() {
      if (!canvas) return
      const bounds = canvas.getBoundingClientRect()
      const scale = window.devicePixelRatio || 1
      canvas.width = Math.max(1, Math.round(bounds.width * scale))
      canvas.height = Math.max(1, Math.round(bounds.height * scale))
      drawRef.current()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  function locate(event: PointerEvent<HTMLCanvasElement>) {
    return toCell(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect())
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    const current = locate(event)
    onPoint(current)
    const rightButton = event.button === 2
    const leftTool = event.button === 0 && activeTool !== 'inspect'
    if (!current || strokeRef.current || !(leftTool || rightButton)) return

    event.currentTarget.setPointerCapture(event.pointerId)
    const erase = rightButton || activeTool === 'eraser'
    strokeRef.current = { id: event.pointerId, last: current, erase }
    onStroke(current, current, erase)
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const current = locate(event)
    const stroke = strokeRef.current
    if (stroke && stroke.id !== event.pointerId) return
    onPoint(current)
    if (!stroke) return

    if (current) {
      const last = stroke.last ?? current
      if (last.x !== current.x || last.y !== current.y || !stroke.last) onStroke(last, current, stroke.erase)
    } else if (stroke.last) onReleaseBrush()
    stroke.last = current
  }

  function stop(event: PointerEvent<HTMLCanvasElement>) {
    if (strokeRef.current?.id === event.pointerId) {
      strokeRef.current = null
      onReleaseBrush()
    }
    if (event.pointerType !== 'mouse') onPoint(null)
  }

  return (
    <canvas
      ref={canvasRef}
      width={worldSize.width}
      height={worldSize.height}
      className="tool-canvas"
      role="img"
      aria-label="模拟画布"
      onPointerMove={move}
      onPointerDown={start}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      onPointerLeave={() => onPoint(null)}
      onPointerCancel={(event) => { stop(event); onPoint(null) }}
      onContextMenu={(event) => event.preventDefault()}
    />
  )
}

export function CanvasPanel({
  worldCanvas, simulation, activeTool, color, radius, point, settings,
  onPoint, onStroke, onReleaseBrush, onTool, onRadius, onGrid, thermalView, onThermal, reactionView, onReaction,
}: CanvasPanelProps) {
  return (
    <main className="canvas-panel" aria-labelledby="canvas-title">
      <div className="panel-heading canvas-heading">
        <h2 id="canvas-title"><Scan /> 实验画布</h2>
        <div className="canvas-actions">
          <SimulationControls {...simulation} />
          <span className="canvas-size">{worldSize.width} × {worldSize.height}</span>
          <button type="button" className="icon-button grid-button" aria-label="显示网格" title="显示网格" aria-pressed={settings.grid} onClick={onGrid}>
            <Grid3X3 />
          </button>
          <button type="button" className="icon-button grid-button" aria-label="热成像" title="切换热成像" aria-pressed={thermalView} onClick={onThermal}>
            <Thermometer />
          </button>
          <button type="button" className="icon-button grid-button" aria-label="反应观察" title="切换反应观察" aria-pressed={reactionView} onClick={onReaction}>
            <Waypoints />
          </button>
        </div>
      </div>

      <ToolBar activeTool={activeTool} radius={radius} onTool={onTool} onRadius={onRadius} />

      <div className="canvas-stage">
        <div className="canvas-viewport">
          {settings.rulers && (
            <>
              <div className="axis axis-x" data-testid="axis-x" aria-hidden="true">{axisX.map((value) => <span key={value}>{value}</span>)}</div>
              <div className="axis axis-y" aria-hidden="true">{axisY.map((value) => <span key={value}>{value}</span>)}</div>
            </>
          )}
          <div className={`canvas-frame${settings.grid ? ' canvas-grid' : ''}${thermalView ? ' thermal-frame' : ''}`}>
            <canvas ref={worldCanvas} width={worldSize.width} height={worldSize.height} className="world-canvas" data-testid="world-pixels" aria-hidden="true" />
            {thermalView && settings.grid && <div className="thermal-grid" aria-hidden="true" />}
            <CanvasTools activeTool={activeTool} color={color} radius={radius} point={point} onPoint={onPoint} onStroke={onStroke} onReleaseBrush={onReleaseBrush} />
            {!point && !simulation.hasParticles && (
              <div className="canvas-hint" aria-hidden="true">
                <span className="canvas-hint-icon"><Crosshair /></span>
                <strong>画布就绪</strong>
                <span>按住左键绘制 · 右键擦除</span>
              </div>
            )}
            <i className="frame-corner corner-tl" /><i className="frame-corner corner-tr" />
            <i className="frame-corner corner-bl" /><i className="frame-corner corner-br" />
          </div>
        </div>
      </div>
      {thermalView && (
        <div className="thermal-legend" aria-label="热成像温度色标">
          <strong>温度 <span>°C</span></strong>
          <div>
            <div className="thermal-gradient" style={{ backgroundImage: `linear-gradient(to right, ${thermalStops.map(({ color }) => color).join(', ')})` }} />
            <div className="thermal-ticks">{thermalStops.map(({ value }) => <span key={value}>{value}</span>)}</div>
          </div>
        </div>
      )}
      {reactionView && (
        <div className="reaction-legend" aria-label="反应类型图例">
          {reactionLegend.map(({ code, name, color }) => <span key={code}><i style={{ backgroundColor: color }} />{name}</span>)}
        </div>
      )}
    </main>
  )
}

import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import { Crosshair, Grid3X3, Scan } from 'lucide-react'
import { toCell, worldSize } from './canvas'
import type { Cell } from './canvas'
import type { Preferences } from './preferences'
import { ToolBar } from './Toolbars'
import type { Tool } from './tools'

interface CanvasPanelProps {
  activeTool: Tool
  color: string
  radius: number
  point: Cell | null
  settings: Preferences
  onPoint: (point: Cell | null) => void
  onTool: (tool: Tool) => void
  onRadius: (radius: number) => void
  onGrid: () => void
}

const axisX = [0, 128, 256, 384, worldSize.width - 1]
const axisY = [0, 72, 144, 216, worldSize.height - 1]

function CanvasPreview({ activeTool, color, radius, point, onPoint }: Pick<
  CanvasPanelProps, 'activeTool' | 'color' | 'radius' | 'point' | 'onPoint'
>) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<() => void>(() => {})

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
      context.strokeStyle = activeTool === 'brush' ? color : '#b7d9df'

      if (activeTool === 'inspect') {
        context.strokeRect(point.x, point.y, 1, 1)
      } else {
        if (activeTool === 'eraser') context.setLineDash([2, 1.5])
        context.beginPath()
        context.arc(x, y, radius, 0, 2 * Math.PI)
        if (activeTool === 'brush') {
          context.fillStyle = color
          context.globalAlpha = 0.16
          context.fill()
          context.globalAlpha = 1
        }
        context.stroke()
      }

      context.setLineDash([])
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

  function preview(event: PointerEvent<HTMLCanvasElement>) {
    onPoint(toCell(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect()))
  }

  return (
    <canvas
      ref={canvasRef}
      width={worldSize.width}
      height={worldSize.height}
      role="img"
      aria-label="工具预览画布"
      onPointerMove={preview}
      onPointerDown={preview}
      onPointerLeave={() => onPoint(null)}
      onPointerCancel={() => onPoint(null)}
    />
  )
}

export function CanvasPanel(props: CanvasPanelProps) {
  return (
    <main className="canvas-panel" aria-labelledby="canvas-title">
      <div className="panel-heading canvas-heading">
        <h2 id="canvas-title"><Scan /> 实验画布</h2>
        <div className="canvas-actions">
          <span className="canvas-size">{worldSize.width} × {worldSize.height}</span>
          <button type="button" className="icon-button grid-button" aria-label="显示网格" title="显示网格" aria-pressed={props.settings.grid} onClick={props.onGrid}>
            <Grid3X3 />
          </button>
        </div>
      </div>

      <ToolBar activeTool={props.activeTool} radius={props.radius} onTool={props.onTool} onRadius={props.onRadius} />

      <div className="canvas-stage">
        <div className="canvas-viewport">
          {props.settings.rulers && (
            <>
              <div className="axis axis-x" data-testid="axis-x" aria-hidden="true">{axisX.map((value) => <span key={value}>{value}</span>)}</div>
              <div className="axis axis-y" aria-hidden="true">{axisY.map((value) => <span key={value}>{value}</span>)}</div>
            </>
          )}
          <div className={`canvas-frame${props.settings.grid ? ' canvas-grid' : ''}`}>
            <CanvasPreview activeTool={props.activeTool} color={props.color} radius={props.radius} point={props.point} onPoint={props.onPoint} />
            {!props.point && (
              <div className="canvas-hint" aria-hidden="true">
                <span className="canvas-hint-icon"><Crosshair /></span>
                <strong>画布就绪</strong>
                <span>移动指针预览当前工具</span>
              </div>
            )}
            <i className="frame-corner corner-tl" /><i className="frame-corner corner-tr" />
            <i className="frame-corner corner-bl" /><i className="frame-corner corner-br" />
          </div>
        </div>
      </div>
    </main>
  )
}

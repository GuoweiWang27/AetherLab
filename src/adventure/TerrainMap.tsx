import { useEffect, useRef, useState } from 'react'
import { paintAvatar, paintWaypoint } from './landscape'
import { mapHeight, mapWidth } from './progress'

export function TerrainMap({ x, facing, walking, lift = 0, wet = false, paint, label, target }: {
  x: number
  facing: -1 | 1
  walking: boolean
  lift?: number
  wet?: boolean
  paint: (context: CanvasRenderingContext2D) => void
  label: string
  target: { x: number; y: number } | null
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const terrain = useRef<HTMLCanvasElement | null>(null)
  const [width, setWidth] = useState(mapWidth)

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const observer = new ResizeObserver(([size]) => {
      if (!size || !size.contentRect.height) return
      setWidth(Math.min(mapWidth, Math.round(size.contentRect.width / size.contentRect.height * mapHeight)))
    })
    observer.observe(surface)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const background = document.createElement('canvas')
    background.width = mapWidth
    background.height = mapHeight
    const context = background.getContext('2d')
    if (context) paint(context)
    terrain.current = background
  }, [paint])

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context || !terrain.current) return
    const offset = Math.round(Math.max(0, Math.min(mapWidth - width, x - width / 2)))
    context.drawImage(terrain.current, -offset, 0)
    context.save()
    context.translate(-offset, 0)
    if (target) paintWaypoint(context, target.x, target.y)
    paintAvatar(context, x, facing, walking, wet, lift)
    context.restore()
  }, [x, facing, walking, lift, paint, target, wet, width])

  return <canvas ref={canvas} className="valley-map" width={width} height={mapHeight} role="img" aria-label={label} data-airborne={lift > 0} />
}

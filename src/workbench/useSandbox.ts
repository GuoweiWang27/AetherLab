import { useCallback, useEffect, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import type { SimulationSpeed } from '../engine/clock'
import type { MaterialId } from '../engine/materials'
import { brushHeat } from '../engine/thermal'
import { World } from '../engine/world'
import type { Cell } from '../engine/world'
import { createWorldRenderer } from '../rendering/worldRenderer'
import type { ViewMode } from '../rendering/worldRenderer'

const sampleMilliseconds = 500
type BrushEffect = MaterialId | 'heat' | 'cool' | 'stir'

function applyBrush(world: World, from: Cell, to: Cell, radius: number, effect: BrushEffect) {
  if (effect === 'stir') {
    world.stirStroke(from, to, radius)
  } else if (effect === 'heat' || effect === 'cool') {
    world.heatStroke(from, to, radius, effect === 'heat' ? brushHeat : -brushHeat)
  } else {
    world.stroke(from, to, radius, effect)
  }
}

export function useSandbox() {
  const [world] = useState(() => new World())
  const [running, setRunning] = useState(true)
  const [speed, setSpeed] = useState<SimulationSpeed>(1)
  const [view, setView] = useState<ViewMode>('material')
  const [metrics, setMetrics] = useState({ fps: null as number | null, tps: null as number | null, count: 0, tick: 0 })
  const canvas = useRef<HTMLCanvasElement>(null)
  const heldBrush = useRef<{ point: Cell; radius: number; effect: BrushEffect } | null>(null)

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return

    const draw = createWorldRenderer(surface, world, view)
    const clock = new SimulationClock()
    let previousTime: number | null = null
    let sampleStart: number | null = null
    let frames = 0
    let ticks = 0

    function resetTiming() {
      previousTime = null
      sampleStart = null
      frames = 0
      ticks = 0
      clock.reset()
      if (document.hidden) heldBrush.current = null
    }

    function frame(now: number) {
      sampleStart ??= now
      if (running && previousTime !== null) {
        const due = clock.advance(now - previousTime, speed)
        const held = heldBrush.current
        for (let index = 0; index < due; index++) {
          if (held) applyBrush(world, held.point, held.point, held.radius, held.effect)
          world.step()
        }
        ticks += due
      }
      previousTime = now
      frames++
      draw()

      const interval = now - sampleStart
      if (interval >= sampleMilliseconds) {
        setMetrics({
          fps: Math.round((frames - 1) * 1000 / interval),
          tps: Math.round(ticks * 1000 / interval),
          count: world.count,
          tick: world.tick,
        })
        sampleStart = now
        frames = 1
        ticks = 0
      }

      frameId = requestAnimationFrame(frame)
    }

    let frameId = requestAnimationFrame(frame)
    document.addEventListener('visibilitychange', resetTiming)
    return () => {
      cancelAnimationFrame(frameId)
      document.removeEventListener('visibilitychange', resetTiming)
    }
  }, [world, running, speed, view])

  const publishWorld = useCallback(() => {
    setMetrics((previous) => ({ ...previous, count: world.count, tick: world.tick }))
  }, [world])

  const toggleRunning = useCallback(() => {
    setRunning((previous) => !previous)
    publishWorld()
  }, [publishWorld])

  function stroke(from: Cell, to: Cell, radius: number, effect: BrushEffect) {
    heldBrush.current = { point: to, radius, effect }
    const revision = world.revision
    const thermalRevision = world.thermalRevision
    applyBrush(world, from, to, radius, effect)
    if (world.revision !== revision || world.thermalRevision !== thermalRevision) publishWorld()
  }

  function releaseBrush() {
    heldBrush.current = null
    publishWorld()
  }

  function step() {
    if (running) return
    world.step()
    publishWorld()
  }

  function clear() {
    world.clear()
    publishWorld()
  }

  return { world, canvas, metrics, running, toggleRunning, speed, setSpeed, view, setView, stroke, releaseBrush, step, clear }
}

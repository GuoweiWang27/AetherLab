import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { mapWidth } from './progress'

type Direction = -1 | 1
const movement = new Set(['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'])

export function useWalker(initialX: number, blocked: boolean, interact: () => void, onStop: (x: number) => void) {
  const position = useRef(initialX)
  const keys = useRef(new Set<string>())
  const pointer = useRef<Direction | 0>(0)
  const airborne = useRef(0)
  const [player, setPlayer] = useState({ x: initialX, facing: 1 as Direction, walking: false, lift: 0 })
  const save = useEffectEvent(onStop)

  function halt() {
    keys.current.clear()
    pointer.current = 0
    airborne.current = 0
    setPlayer((previous) => previous.walking || previous.lift ? { ...previous, walking: false, lift: 0 } : previous)
  }

  function moveBy(delta: number) {
    position.current = Math.max(12, Math.min(mapWidth - 12, position.current + delta))
    return Math.round(position.current)
  }

  function nudge(direction: Direction, distance = 12) {
    const x = moveBy(direction * distance)
    setPlayer((previous) => ({ ...previous, x, facing: direction, walking: false }))
    onStop(position.current)
  }

  function start(event: PointerEvent<HTMLButtonElement>, direction: Direction) {
    if (blocked || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointer.current = direction
    nudge(direction, 3)
  }

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (blocked || event.altKey || event.ctrlKey || event.metaKey) return
    if (movement.has(event.code)) {
      event.preventDefault()
      keys.current.add(event.code)
    }
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault()
      interact()
    }
    if (event.code === 'Space' && !(event.target instanceof HTMLElement &&
      event.target.closest('button:focus-visible, input, select, textarea, a:focus-visible, [contenteditable]'))) {
      event.preventDefault()
      if (!event.repeat) jump()
    }
  })

  function jump() {
    if (!blocked && airborne.current === 0) airborne.current = 1
  }

  useEffect(() => {
    const down = (event: KeyboardEvent) => handleKey(event)
    const up = (event: KeyboardEvent) => keys.current.delete(event.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', halt)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', halt)
    }
  }, [])

  useEffect(() => {
    if (blocked) return
    let frame = 0
    let previous: number | undefined
    let walking = false
    function move(now: number) {
      const elapsed = Math.min(45, now - (previous ?? now))
      previous = now
      const direction = pointer.current ||
        Number(keys.current.has('KeyD') || keys.current.has('ArrowRight')) -
        Number(keys.current.has('KeyA') || keys.current.has('ArrowLeft'))
      const jumping = airborne.current > 0
      if (jumping) {
        airborne.current += elapsed
        if (airborne.current >= 560) airborne.current = 0
      }
      const phase = airborne.current / 560
      const lift = Math.round(140 * phase * (1 - phase))
      if (direction || walking || jumping) {
        const x = direction ? moveBy(elapsed * direction * 0.113) : Math.round(position.current)
        setPlayer((previous) => {
          const facing = direction ? direction > 0 ? 1 : -1 : previous.facing
          return previous.x === x && previous.walking === Boolean(direction) && previous.facing === facing && previous.lift === lift
            ? previous : { x, facing, walking: Boolean(direction), lift }
        })
      }
      if (!direction && walking) save(position.current)
      walking = Boolean(direction)
      frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
    return () => cancelAnimationFrame(frame)
  }, [blocked])

  return { player, location: () => position.current, halt, nudge, start, jump }
}

export function WalkingControls({ walker, label, onInteract }: {
  walker: ReturnType<typeof useWalker>
  label?: string
  onInteract: () => void
}) {
  return (
    <div className="valley-controls" aria-label="探索控制">
      <div>
        {([-1, 1] as const).map((direction) => {
          const Icon = direction === -1 ? ArrowLeft : ArrowRight
          const name = direction === -1 ? '向左移动' : '向右移动'
          return <button key={direction} type="button" aria-label={name} title={name}
            onPointerDown={(event) => walker.start(event, direction)} onLostPointerCapture={walker.halt}
            onPointerUp={walker.halt} onPointerCancel={walker.halt}
            onClick={(event) => { if (!event.detail) walker.nudge(direction) }}><Icon /></button>
        })}
        <button type="button" aria-label="跳跃" title="跳跃（空格）" onClick={walker.jump}><ArrowUp /></button>
      </div>
      <button type="button" className="valley-interact" disabled={!label} onClick={onInteract}><kbd>E</kbd>{label ?? '靠近地标后交互'}</button>
    </div>
  )
}

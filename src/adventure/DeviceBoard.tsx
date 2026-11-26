import { useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { DeviceArt } from './apparatusArt'
import { DevicePicture } from './DevicePicture'

interface Position { x: number; y: number }
export type DeviceLayout<Id extends string> = Partial<Record<Id, Position>>

export function reaches(position: Position | undefined, x: number, y: number) {
  return !!position && Math.abs(position.x - x) <= 11 && Math.abs(position.y - y) <= 13
}

export function DeviceBoard<Id extends string>({
  devices, layout, onChange, locked, running, captions, hint, children, clickToPlace = false,
}: {
  devices: readonly { id: Id; name: string; art: DeviceArt; width: number }[]
  layout: DeviceLayout<Id>
  onChange: (layout: DeviceLayout<Id>) => void
  locked: boolean
  running: boolean
  captions: readonly [string, string]
  hint: readonly [string, string]
  children: ReactNode
  clickToPlace?: boolean
}) {
  const gesture = useRef<{ id: Id; pointer: number; x: number; y: number } | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [ghost, setGhost] = useState<{ id: Id; x: number; y: number } | null>(null)
  const [selected, setSelected] = useState<Id | null>(null)
  const [pickedByPointer, setPickedByPointer] = useState(false)
  const [cursor, setCursor] = useState<Position>({ x: 50, y: 50 })
  const [showHint, setShowHint] = useState(false)
  const [showExample, setShowExample] = useState(false)

  function place(id: Id, position: Position) {
    const width = devices.find((item) => item.id === id)!.width
    const placed = {
      x: Math.max(width / 2, Math.min(100 - width / 2, position.x)),
      y: Math.max(width * 0.54, Math.min(100 - width * 0.54, position.y)),
    }
    onChange({ ...layout, [id]: placed })
  }

  function selectPart(id: Id, pointer: boolean) {
    setSelected(id)
    setPickedByPointer(pointer)
    setCursor(layout[id] ?? { x: 50, y: 50 })
    frame.current?.focus({ preventScroll: true })
  }

  function placeAtPointer(id: Id, x: number, y: number) {
    const box = frame.current!.getBoundingClientRect()
    place(id, { x: (x - box.left) * 100 / box.width, y: (y - box.top) * 100 / box.height })
  }

  function finish(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const active = gesture.current
    if (active?.pointer !== event.pointerId) return
    gesture.current = null
    setGhost(null)
    if (!commit || locked) return
    if (Math.hypot(event.clientX - active.x, event.clientY - active.y) < 4) {
      if (clickToPlace) selectPart(active.id, true)
      return
    }
    const target = document.elementFromPoint(event.clientX, event.clientY)
    if (target?.closest('[data-device-tray]')) {
      const rest = { ...layout }
      delete rest[active.id]
      onChange(rest)
    } else if (target && frame.current?.contains(target)) {
      placeAtPointer(active.id, event.clientX, event.clientY)
    }
  }

  function part(device: typeof devices[number]) {
    const placed = !!layout[device.id]
    return (
      <button type="button" className="device-part" data-grabbed={ghost?.id === device.id || (clickToPlace && selected === device.id)}
        disabled={locked} aria-label={placed ? `移动${device.name}` : `拖动${device.name}`}
        aria-pressed={clickToPlace ? selected === device.id : undefined}
        onPointerDown={(event) => {
          if (locked || event.button !== 0 || gesture.current) return
          event.currentTarget.setPointerCapture(event.pointerId)
          gesture.current = { id: device.id, pointer: event.pointerId, x: event.clientX, y: event.clientY }
          setSelected(null)
        }}
        onPointerMove={(event) => {
          const active = gesture.current
          if (active?.pointer === event.pointerId && Math.hypot(event.clientX - active.x, event.clientY - active.y) >= 4) {
            setGhost({ id: active.id, x: event.clientX, y: event.clientY })
          }
        }}
        onPointerUp={(event) => finish(event, true)} onPointerCancel={(event) => finish(event, false)}
        onLostPointerCapture={(event) => finish(event, false)}
        onClick={(event) => {
          if (event.detail) return
          selectPart(device.id, false)
        }}>
        <DevicePicture art={device.art} running={placed && running} />
        <span className={placed ? 'device-mounted-name' : undefined}>{device.name}</span>
      </button>
    )
  }

  const floating = devices.find((device) => device.id === ghost?.id)
  return (
    <div className="device-board">
      <div className="device-tray" data-device-tray>
        <span>部件架</span>
        {devices.filter(({ id }) => !layout[id]).map((device) => <div key={device.id}>{part(device)}</div>)}
        <button type="button" className="device-hint" aria-expanded={showHint} onClick={() => { setShowHint(!showHint); setShowExample(false) }}>提示</button>
      </div>
      {showHint && <div className="apparatus-hint">
        <p>{hint[0]}</p>
        <button type="button" aria-expanded={showExample} onClick={() => setShowExample(!showExample)}>安装建议</button>
        {showExample && <p>{hint[1]}</p>}
      </div>}
      <div ref={frame} className="separator-scope" data-testid="device-stage" tabIndex={selected && !locked ? 0 : -1}
        aria-label="设备画框。方向键移动，回车放置，Delete 放回部件架，Escape 取消"
        onClick={(event) => {
          if (!clickToPlace || !pickedByPointer || !selected || locked ||
            (event.target instanceof Element && event.target.closest('button'))) return
          placeAtPointer(selected, event.clientX, event.clientY)
          setSelected(null)
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || !selected || locked) return
          const { key } = event
          if (key.startsWith('Arrow')) {
            const x = cursor.x + (key === 'ArrowLeft' ? -5 : key === 'ArrowRight' ? 5 : 0)
            const y = cursor.y + (key === 'ArrowUp' ? -5 : key === 'ArrowDown' ? 5 : 0)
            setCursor({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) })
          } else if (key === 'Enter' || key === ' ') {
            place(selected, cursor)
            setSelected(null)
          } else if (key === 'Delete') {
            const rest = { ...layout }
            delete rest[selected]
            onChange(rest)
            setSelected(null)
          } else if (key === 'Escape') {
            setSelected(null)
          } else return
          event.preventDefault()
          event.stopPropagation()
        }}>
        {children}
        <div className="apparatus-captions" aria-hidden="true"><span>{captions[0]}</span><span>{captions[1]}</span></div>
        {devices.map((device) => {
          const position = layout[device.id]
          return position && <div key={device.id} className="device-slot" data-placed-device={device.id}
            style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${device.width}%` }}>{part(device)}</div>
        })}
        {selected && !locked && !pickedByPointer && <span aria-hidden="true" className="device-cursor" style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}>+</span>}
      </div>
      {selected && !locked && <p className="device-message" role="status">
        {pickedByPointer ? `已选${devices.find(({ id }) => id === selected)?.name}，点画框空白处放置。` : '用方向键移动十字光标，按回车放置。'}
      </p>}
      {ghost && floating && <div aria-hidden="true" className="device-ghost" style={{ left: ghost.x, top: ghost.y }}><DevicePicture art={floating.art} /></div>}
    </div>
  )
}

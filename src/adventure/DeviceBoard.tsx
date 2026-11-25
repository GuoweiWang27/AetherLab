import { useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { DeviceArt } from './apparatusArt'
import { DevicePicture } from './DevicePicture'

interface Device<Id extends string> {
  id: Id
  name: string
  slot: string
  art: DeviceArt
  anchor: readonly [x: number, y: number, width: number]
}

export function DeviceBoard<Id extends string>({ devices, installed, onChange, locked, running, captions, children }: {
  devices: readonly Device<Id>[]
  installed: readonly Id[]
  onChange: (ids: Id[]) => void
  locked: boolean
  running: boolean
  captions: readonly [string, string]
  children: ReactNode
}) {
  const gesture = useRef<{ id: Id; pointer: number; x: number; y: number } | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [ghost, setGhost] = useState<{ id: Id; x: number; y: number } | null>(null)
  const [selected, setSelected] = useState<Id | null>(null)
  const [message, setMessage] = useState('')
  const [hover, setHover] = useState<string | null>(null)
  function targetAt(x: number, y: number) {
    const element = document.elementFromPoint(x, y)
    const slot = element?.closest<HTMLElement>('[data-device-slot]')?.dataset.deviceSlot
    if (slot) return slot
    const frame = stage.current
    if (!element || !frame?.contains(element)) return undefined
    const { left, width } = frame.getBoundingClientRect()
    return devices.find(({ anchor: [anchorX] }) => (anchorX < 50) === (x < left + width / 2))?.id
  }

  function drop(id: Id, target: string | undefined) {
    const device = devices.find((part) => part.id === id)!
    if (target === id && !installed.includes(id)) {
      onChange([...installed, id])
      setMessage(`${device.name}已安装。`)
    } else if (target === 'tray' && installed.includes(id)) {
      onChange(installed.filter((part) => part !== id))
      setMessage(`${device.name}已放回部件架。`)
    } else if (target && target !== 'tray' && target !== id) {
      setMessage(`把${device.name}放到「${device.slot}」。`)
    }
  }

  function start(event: PointerEvent<HTMLButtonElement>, id: Id) {
    if (locked || event.button !== 0 || gesture.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY }
    setSelected(null)
    setMessage('')
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current
    if (active?.pointer !== event.pointerId) return
    if (!ghost && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 4) return
    setGhost({ id: active.id, x: event.clientX, y: event.clientY })
    setHover(targetAt(event.clientX, event.clientY) ?? null)
  }

  function finish(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const active = gesture.current
    if (active?.pointer !== event.pointerId) return
    if (commit && !locked && Math.hypot(event.clientX - active.x, event.clientY - active.y) >= 4) {
      drop(active.id, targetAt(event.clientX, event.clientY))
    }
    gesture.current = null
    setGhost(null)
    setHover(null)
  }

  function part(device: Device<Id>) {
    const fitted = installed.includes(device.id)
    return (
      <button type="button" className="device-part" data-grabbed={ghost?.id === device.id || selected === device.id}
        disabled={locked} aria-label={fitted ? `已安装${device.name}` : `拖动${device.name}`}
        onPointerDown={(event) => start(event, device.id)} onPointerMove={move}
        onPointerUp={(event) => finish(event, true)} onPointerCancel={(event) => finish(event, false)}
        onLostPointerCapture={(event) => finish(event, false)}
        onClick={(event) => {
          if (!event.detail) {
            setSelected(device.id)
            setMessage(`已选中${device.name}，用 Tab 选择插槽或部件架。`)
          }
        }}>
        <DevicePicture art={device.art} running={fitted && running} />
        {fitted ? <span className="device-mounted-name">{device.name}</span> : <span>{device.name}</span>}
      </button>
    )
  }

  const floating = devices.find((device) => device.id === ghost?.id)
  return (
    <div className="device-board" onKeyDown={(event) => {
      if (event.key === 'Escape' && selected) {
        event.preventDefault()
        event.stopPropagation()
        setSelected(null)
        setMessage('')
      }
    }}>
      <div className="device-tray" data-device-slot="tray" data-target={hover === 'tray' && ghost && installed.includes(ghost.id)}>
        <span>部件架</span>
        {devices.filter(({ id }) => !installed.includes(id)).map((device) => <div key={device.id}>{part(device)}</div>)}
        {installed.length === devices.length && <small>部件已装齐</small>}
        {selected && installed.includes(selected) && <button type="button" className="device-return" onClick={(event) => {
          if (!event.detail) { drop(selected, 'tray'); setSelected(null) }
        }}>放回部件架</button>}
      </div>
      <div ref={stage} className="separator-scope" data-testid="device-stage">
        {children}
        <div className="apparatus-captions" aria-hidden="true"><span>{captions[0]}</span><span>{captions[1]}</span></div>
        {devices.map((device) => {
          const [x, y, width] = device.anchor
          return (
            <div key={device.id} className="device-slot" data-device-slot={device.id}
              data-target={hover === device.id && ghost?.id === device.id}
              data-invalid={hover === device.id && ghost?.id !== device.id}
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }}>
              {installed.includes(device.id) ? part(device) : <button type="button" className="device-empty" disabled={locked}
                aria-label={device.slot} aria-keyshortcuts="Enter Space" onClick={(event) => {
                  if (selected && !event.detail) { drop(selected, device.id); setSelected(null) }
                }}><DevicePicture art={device.art} /><span>放置{device.name}</span></button>}
            </div>
          )
        })}
      </div>
      <p className="device-message" role="status">{message}</p>
      {ghost && floating && <div aria-hidden="true" className="device-ghost" style={{ left: ghost.x, top: ghost.y }}><DevicePicture art={floating.art} /></div>}
    </div>
  )
}

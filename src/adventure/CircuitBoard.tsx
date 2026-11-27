import { Battery, Box, Cable, Droplet, Flame, Gauge, Lightbulb, PackageCheck, PackageOpen, ToggleLeft, Trash2, Wind, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { distributionFuseLimit, measure, measureDistribution, partIds, parts, protect, protectDistribution, terminal, terminalName } from './ruinsState'
import type { Part, Position, Wiring } from './ruinsState'

const icons = {
  battery: Battery, lamp: Lightbulb, switch: ToggleLeft, copper: Box, glass: Box,
  heater: Flame, feeder: PackageOpen, collector: PackageCheck, waterPump: Droplet,
  charger: Zap, busSource: Zap, furnaceCtrl: Flame, coolingFan: Wind, resistor: Gauge,
}
const wireColors = ['#78dacf', '#dfad7d', '#98b6ed', '#e1a1c7']
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const availableParts: Record<'light' | 'heat' | 'transport' | 'water' | 'pulse' | 'distribution', readonly Part[]> = {
  light: ['battery', 'switch', 'lamp', 'copper', 'glass'],
  heat: ['battery', 'switch', 'heater', 'copper', 'glass'],
  transport: ['battery', 'switch', 'feeder', 'collector', 'copper', 'glass'],
  water: ['battery', 'switch', 'waterPump', 'copper', 'glass'],
  pulse: ['battery', 'switch', 'charger', 'copper', 'glass'],
  distribution: ['busSource', 'switch', 'furnaceCtrl', 'coolingFan', 'resistor', 'copper'],
}

export function CircuitBoard({ wiring, change, stable = false, mode = 'light', loadOn = true }: {
  wiring: Wiring; change: (next: Wiring) => void; stable?: boolean; mode?: keyof typeof availableParts; loadOn?: boolean
}) {
  const board = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: Part; pointer: number; x: number; y: number } | null>(null)
  const [preview, setPreview] = useState<{ id: Part; point: Position } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [placement, setPlacement] = useState<Part | null>(null)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const [message, setMessage] = useState('')
  const isDistribution = mode === 'distribution'
  const readings = useMemo(() => measure(wiring, undefined, loadOn), [wiring, loadOn])
  const distReadings = useMemo(() => measureDistribution(wiring), [wiring])
  const guard = isDistribution ? protectDistribution : protect
  const load = mode === 'heat' ? '电阻加热器' : mode === 'water' ? '水泵电机' : mode === 'pulse' ? '核心充能器' : '检修灯'
  const transport = mode === 'transport'
  const layout = useMemo(() => preview ? { ...wiring.layout, [preview.id]: preview.point } : wiring.layout, [preview, wiring.layout])

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, 1000, 500)
    context.lineWidth = 4
    context.lineCap = 'round'
    wiring.wires.forEach(([a, b], index) => {
      const [aPart, aSide] = a.split(':') as [Part, string]
      const [bPart, bSide] = b.split(':') as [Part, string]
      const from = layout[aPart]!
      const to = layout[bPart]!
      const ax = from.x * 10 + (aSide === '0' ? -78 : 78)
      const bx = to.x * 10 + (bSide === '0' ? -78 : 78)
      const ay = from.y * 5
      const by = to.y * 5
      const bend = Math.max(30, Math.min(95, Math.abs(ax - bx) / 3))
      context.beginPath()
      context.moveTo(ax, ay)
      context.bezierCurveTo(ax + (aSide === '0' ? -bend : bend), ay + 20, bx + (bSide === '0' ? -bend : bend), by + 20, bx, by)
      context.strokeStyle = '#121f28'
      context.lineWidth = 8
      context.stroke()
      context.lineWidth = 4
      context.strokeStyle = wireColors[index % wireColors.length]!
      context.stroke()
    })
  }, [layout, wiring.wires])

  function position(x: number, y: number): Position {
    const box = board.current!.getBoundingClientRect()
    return { x: clamp((x - box.left) / box.width * 100, 12, 88), y: clamp((y - box.top) / box.height * 100, 14, 86) }
  }

  function place(id: Part, point: Position) {
    change({ ...wiring, layout: { ...wiring.layout, [id]: point } })
    setPlacement(null)
  }

  function start(event: PointerEvent<HTMLButtonElement>, id: Part) {
    if (event.button !== 0 || drag.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function moved(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current
    return active?.pointer === event.pointerId && Math.hypot(active.x - event.clientX, active.y - event.clientY) >= 5
  }

  function dragHandlers(id: Part) {
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => start(event, id),
      onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
        if (moved(event)) setPreview({ id, point: position(event.clientX, event.clientY) })
      },
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
        if (moved(event) && board.current?.contains(document.elementFromPoint(event.clientX, event.clientY))) {
          place(id, position(event.clientX, event.clientY))
        }
        drag.current = null
        setPreview(null)
      },
      onLostPointerCapture: () => { drag.current = null; setPreview(null) },
    }
  }

  function connect(id: string) {
    if (!selected || selected === id) {
      setSelected(selected === id ? null : id)
      return
    }
    const exists = wiring.wires.some(([a, b]) => (a === id && b === selected) || (a === selected && b === id))
    if (!exists) change(guard({ ...wiring, wires: [...wiring.wires, [selected, id]] }))
    setSelected(null)
  }

  return (
    <section className="ruins-circuit" aria-label="直流电路板">
      <div className="ruins-tools">
        <span>部件架</span>
        {availableParts[mode].filter((id) => !wiring.layout[id]).map((id) => {
          const Icon = icons[id]
          return <button type="button" className="ruins-drag" key={id} {...dragHandlers(id)}
            aria-pressed={placement === id} onClick={() => { setPlacement(placement === id ? null : id); setSelected(null) }}><Icon />{parts[id].name}</button>
        })}
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>{isDistribution
          ? '12V母线（内阻 1 Ω）配有 2.5 A 保险丝。把两台 6 Ω 设备直接并联会使总电流达 3.0 A 烧断保险丝；你可以采用串联，或并联后再串联 2 Ω 限流电阻！'
          : transport ? '送料器停止后，回收器还要继续收走途中的材料。想一想怎样让两台设备各有一条供电支路。' : `电流需要闭合回路。先看开关能否接通，再想想${load}的两个端子如何分别通向电池两极。`}</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>接线建议</button>
        {example && <p>{isDistribution
          ? '方案一（并联限流）：12V母线正极→开关→限流电阻，限流电阻右端分别接主炉温控左端与冷却风机左端，两台设备右端接回12V母线负极（总电流 2.00 A，单台 6.00 W）。方案二（直接串联）：母线正极→开关→主炉温控→冷却风机→母线负极（总电流 0.92 A，单台 5.11 W）。'
          : transport
          ? '电池正极接开关左端，开关右端分别接两台设备的左端，两台设备的右端都接回电池负极。选择送料计数规则，把阈值设为目标数量，再合上开关运行批次。'
          : `依次连接电池正极到开关左端、开关右端到${load}左端、${load}右端到电池负极。合上开关，观察读数变化。`}</p>}
      </div>}
      <div ref={board} className="ruins-board" data-testid="circuit-board">
        <canvas ref={canvas} width={1000} height={500} aria-hidden="true" />
        {placement && <button type="button" className="ruins-placement" aria-label={`放置${parts[placement].name}`}
          onClick={(event) => {
            const index = availableParts[mode].indexOf(placement)
            place(placement, event.detail ? position(event.clientX, event.clientY) : { x: 18 + index % 3 * 31, y: index < 3 ? 34 : 70 })
          }}>
          <span>点电路板放置{parts[placement].name}</span>
        </button>}
        {partIds.filter((id) => layout[id]).map((id) => {
          const point = layout[id]!
          const Icon = icons[id]
          return <div key={id} className="ruins-part" style={{ left: `${point.x}%`, top: `${point.y}%` }}
            data-lit={(id === 'lamp' && readings.power > 0.01) || (id === 'heater' && readings.heaterPower > 0.01) ||
              (id === 'feeder' && readings.feederPower >= 1) || (id === 'collector' && readings.collectorPower >= 1) ||
              (id === 'waterPump' && readings.pumpPower >= 1) || (id === 'charger' && readings.chargerPower >= 1) ||
              (id === 'furnaceCtrl' && distReadings.furnacePower >= 4) || (id === 'coolingFan' && distReadings.fanPower >= 4)}>
            <button type="button" className="ruins-drag" aria-label={`移动${parts[id].name}`} {...dragHandlers(id)}
              onClick={(event) => { if (!event.detail) setPlacement(id) }}>
              <Icon /><span>{parts[id].name}</span>
            </button>
            {[0, 1].map((side) => {
              const endpoint = terminal(id, side)
              return <button key={side} type="button" className="ruins-terminal" data-side={side} aria-label={terminalName(endpoint)}
                aria-pressed={selected === endpoint} onClick={() => { setPlacement(null); connect(endpoint) }}>
                {id === 'battery' || id === 'busSource' ? side === 0 ? '+' : '−' : '·'}
              </button>
            })}
          </div>
        })}
      </div>
      <div className="ruins-tools">
        <button type="button" disabled={!wiring.layout.switch} aria-pressed={wiring.closed}
          onClick={() => change(guard({ ...wiring, closed: !wiring.closed }))}>{wiring.closed ? '断开开关' : '合上开关'}</button>
        <button type="button" disabled={wiring.trip === null} onClick={() => {
          const checkCurrent = isDistribution ? measureDistribution(wiring, true).current : measure(wiring, true).current
          const limit = isDistribution ? distributionFuseLimit : 0.8
          if (checkCurrent > limit) { setMessage('过流路径仍存在，请拆线或断开开关。'); return }
          setMessage('')
          change({ ...wiring, trip: null })
        }}>复位保护</button>
        <span role="status">{selected ? `已选${terminalName(selected)}，请选择另一端。` : wiring.trip !== null ? `过流保护已断开电源 · 触发电流 ${wiring.trip.toFixed(2)} A` : stable ? '检修灯已稳定点亮。' : '依次选择两个端子接线。'}</span>
      </div>
      {message && wiring.trip !== null && <p role="status">{message}</p>}
      <dl className="ruins-readings">
        <div><dt>{isDistribution ? '母线端电压' : '电源端电压'}</dt><dd>{(isDistribution ? distReadings.voltage : readings.voltage).toFixed(2)} V</dd></div>
        <div><dt>{isDistribution ? '总电流 (上限 2.50 A)' : '电源支路电流'}</dt><dd>{(isDistribution ? distReadings.current : readings.current).toFixed(2)} A</dd></div>
        {isDistribution ? <>
          <div><dt>主炉温控功率</dt><dd>{distReadings.furnacePower.toFixed(2)} W</dd></div>
          <div><dt>冷却风机功率</dt><dd>{distReadings.fanPower.toFixed(2)} W</dd></div>
        </> : transport ? <>
          <div><dt>送料器功率</dt><dd>{readings.feederPower.toFixed(2)} W</dd></div>
          <div><dt>回收器功率</dt><dd>{readings.collectorPower.toFixed(2)} W</dd></div>
        </> : <div><dt>{load}功率</dt><dd>{(mode === 'heat' ? readings.heaterPower : mode === 'water' ? readings.pumpPower : mode === 'pulse' ? readings.chargerPower : readings.power).toFixed(2)} W</dd></div>}
      </dl>
      {wiring.wires.length > 0 && <ul className="ruins-wires" aria-label="已接导线">
        {wiring.wires.map(([a, b], index) => <li key={`${a}-${b}`}>
          <Cable style={{ color: wireColors[index % wireColors.length] }} />
          <span>{terminalName(a)} ↔ {terminalName(b)}</span>
          <button type="button" aria-label={`拆除${terminalName(a)}到${terminalName(b)}的导线`}
            onClick={() => { setMessage(''); change(guard({ ...wiring, wires: wiring.wires.filter((_, i) => i !== index) })) }}><Trash2 /></button>
        </li>)}
      </ul>}
    </section>
  )
}

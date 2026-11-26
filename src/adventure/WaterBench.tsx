import { useEffect, useMemo, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import { CircuitBoard } from './CircuitBoard'
import { DeviceBoard } from './DeviceBoard'
import type { DeviceLayout } from './DeviceBoard'
import { measure } from './ruinsState'
import type { Wiring } from './ruinsState'
import { atThreshold, capacity, completeRoute, initialWater, stepWater, targetWater } from './waterSupply'
import type { Pipe, Port, Sensor } from './waterSupply'

const devices = [
  { id: 'pump', art: 'pump', name: '水泵', width: 22 },
  { id: 'valve', art: 'valve', name: '阀门', width: 22 },
] as const
const names: Record<Port, string> = {
  'source-out': '储水箱出口', 'target-in': '目标水箱入口',
  'pump-in': '水泵入口', 'pump-out': '水泵出口',
  'valve-in': '阀门入口', 'valve-out': '阀门出口',
}
const output = (port: Port) => port.endsWith('-out')
const liters = (water: number) => (water / 10).toFixed(1)

export function WaterBench({ wiring, change, completed, record }: {
  wiring: Wiring; change: (wiring: Wiring) => void; completed: boolean; record: () => void
}) {
  const [layout, setLayout] = useState<DeviceLayout<'pump' | 'valve'>>({})
  const [pipes, setPipes] = useState<Pipe[]>([])
  const [selected, setSelected] = useState<Port | null>(null)
  const [message, setMessage] = useState('')
  const [valveOpen, setValveOpen] = useState(false)
  const [sensor, setSensor] = useState<Sensor>('off')
  const [threshold, setThreshold] = useState(targetWater)
  const [water, setWater] = useState(initialWater)
  const waterRef = useRef(initialWater)
  const [running, setRunning] = useState(false)
  const [automaticStop, setAutomaticStop] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const route = completeRoute(pipes)
  const power = useMemo(() => measure(wiring).pumpPower, [wiring])
  const cutoff = atThreshold(water, sensor, threshold)
  const directPipe = pipes.some(([from, to]) => from === 'source-out' && to === 'target-in')
  const startIssue = directPipe ? '水箱直连绕过了水泵和阀门，无法启动供水。'
    : !layout.pump || !layout.valve ? '请先在画框中放置水泵和阀门。'
      : !route ? '管路需经过水泵和阀门，才能从储水箱送到目标水箱。'
        : !valveOpen ? '阀门关闭，水流为零。'
          : power < 1 ? '水泵电机功率不足，请检查电路和开关。' : ''
  const flowing = running && route && valveOpen && power >= 1 && !cutoff
  const positions = useMemo(() => {
    const result: Partial<Record<Port, { x: number; y: number }>> = {
      'source-out': { x: 22, y: 62 }, 'target-in': { x: 78, y: 62 },
    }
    for (const id of ['pump', 'valve'] as const) {
      const point = layout[id]
      if (!point) continue
      result[`${id}-in`] = { x: point.x - 11, y: point.y + 2 }
      result[`${id}-out`] = { x: point.x + 11, y: point.y + 2 }
    }
    return result
  }, [layout])

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, 600, 270)
    context.lineCap = 'round'
    for (const [from, to] of pipes) {
      const a = positions[from]
      const b = positions[to]
      if (!a || !b) continue
      context.beginPath()
      context.moveTo(a.x * 6, a.y * 2.7)
      context.bezierCurveTo(a.x * 6 + 35, a.y * 2.7, b.x * 6 - 35, b.y * 2.7, b.x * 6, b.y * 2.7)
      context.strokeStyle = '#0c1821'
      context.lineWidth = 9
      context.stroke()
      context.strokeStyle = flowing ? '#8be7eb' : '#597b89'
      context.lineWidth = 5
      context.stroke()
    }
  }, [flowing, pipes, positions])

  useEffect(() => {
    if (!running) return
    const clock = new SimulationClock()
    let previous = performance.now()
    let frame = 0
    function tick(now: number) {
      if (startIssue) { setRunning(false); return }
      const steps = clock.advance(now - previous, 1)
      previous = now
      let next = waterRef.current
      for (let i = 0; i < steps && !atThreshold(next, sensor, threshold); i++) {
        next = stepWater(next, power >= 1, route, valveOpen)
      }
      const transferred = next !== waterRef.current
      if (transferred) { waterRef.current = next; setWater(next) }
      if (atThreshold(next, sensor, threshold) || next.source === 0 || next.target >= capacity) {
        if (transferred && sensor === 'target' && atThreshold(next, sensor, threshold)) setAutomaticStop(true)
        setRunning(false)
      } else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [power, route, running, sensor, startIssue, threshold, valveOpen])

  function connect(port: Port) {
    if (!selected || selected === port) { setSelected(selected === port ? null : port); setMessage(''); return }
    setSelected(null)
    if (output(selected) === output(port)) { setMessage('管道两端需要一个出口和一个入口。'); return }
    const [from, to] = output(selected) ? [selected, port] : [port, selected]
    setPipes((current) => [...current.filter(([a, b]) => a !== from && b !== to), [from, to]])
    setMessage('')
  }

  return <>
    <p>拖动水泵和阀门，或点部件后点画框空白处放置。目标水箱到 {liters(targetWater)} L 时自动停泵。</p>
    <DeviceBoard devices={devices} layout={layout} onChange={(next) => {
      setLayout(next)
      setSelected(null)
      setPipes((current) => current.filter((pipe) => pipe.every((port) =>
        !port.startsWith('pump-') || !!next.pump) && pipe.every((port) => !port.startsWith('valve-') || !!next.valve)))
    }} locked={running} running={flowing} clickToPlace captions={['储水箱', '目标水箱']}
      hint={['水泵需要电力，水还需要一条经过设备的通路。液位传感器应读到你想控制的那只水箱。',
        '用管道依次连接储水箱出口、水泵、阀门和目标水箱入口，打开阀门。将传感器设在目标水箱，再给水泵电机接线。']}>
      <div className="water-diagram">
        <canvas ref={canvas} width={600} height={270} aria-hidden="true" />
        {(['source', 'target'] as const).map((tank) => <div key={tank} className="water-tank" data-tank={tank} data-sensed={sensor === tank}>
          <span style={{ height: `${water[tank] / (tank === 'source' ? initialWater.source : capacity) * 100}%` }} />
          <b>{liters(water[tank])} L</b>
        </div>)}
        {Object.entries(positions).map(([key, point]) => {
          const port = key as Port
          return <button key={port} type="button" className="water-port" aria-label={names[port]} title={names[port]}
            aria-pressed={selected === port} style={{ left: `${point.x}%`, top: `${point.y}%` }}
            onClick={() => connect(port)}>{output(port) ? '→' : '·'}</button>
        })}
      </div>
    </DeviceBoard>
    <div className="ruins-tools transport-controls">
      <button type="button" disabled={!layout.valve} onClick={() => setValveOpen(!valveOpen)}>{valveOpen ? '关闭阀门' : '打开阀门'}</button>
      <label>液位探头 <select value={sensor} onChange={(event) => { setAutomaticStop(false); setSensor(event.target.value as Sensor) }}>
        <option value="off">未安装</option><option value="source">储水箱</option><option value="target">目标水箱</option>
      </select></label>
      <label>停泵设定 <select value={threshold} disabled={sensor === 'off'}
        onChange={(event) => { setAutomaticStop(false); setThreshold(Number(event.target.value)) }}>
        {[120, 150, 180, 210, 240].map((value) => <option key={value} value={value}>{liters(value)} L</option>)}
      </select></label>
      <button type="button" disabled={!running && (cutoff || water.target >= capacity || water.source === 0)}
        onClick={() => {
          setMessage('')
          if (running) setRunning(false)
          else if (!startIssue) setRunning(true)
        }}>{running ? '暂停供水' : '启动供水'}</button>
      <button type="button" onClick={() => { setRunning(false); setAutomaticStop(false); waterRef.current = initialWater; setWater(initialWater) }}>重置水量</button>
      <button type="button"
        className={!completed && !running && route && automaticStop && cutoff && water.target === targetWater ? 'ruins-record-ready' : undefined}
        disabled={completed || running || !route || !automaticStop || !cutoff || water.target !== targetWater}
        onClick={record}>记录供水结果</button>
    </div>
    <p role="status">{message || (automaticStop ? '液位达到设定值，水泵已自动停机。' : cutoff ? '探头读数已达到设定值，控制器禁止启动。'
      : startIssue || (flowing ? '正在供水 · 6.0 L/s' : '供水待机。'))}</p>
    <dl className="ruins-readings">
      <div><dt>储水箱</dt><dd>{liters(water.source)} L</dd></div>
      <div><dt>目标水箱</dt><dd data-testid="water-target">{liters(water.target)} L</dd></div>
      <div><dt>总水量</dt><dd>{liters(water.source + water.target)} L</dd></div>
    </dl>
    {pipes.length > 0 && <ul className="ruins-wires" aria-label="已接管道">
      {pipes.map(([from, to]) => <li key={`${from}-${to}`}>{names[from]} → {names[to]}
        <button type="button" onClick={() => setPipes((current) => current.filter(([port]) => port !== from))}>拆管</button></li>)}
    </ul>}
    <CircuitBoard wiring={wiring} change={change} mode="water" loadOn={!cutoff} />
  </>
}

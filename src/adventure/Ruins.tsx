import { DoorOpen, Lightbulb } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
import { CircuitBoard } from './CircuitBoard'
import type { ExplorationSummary, RegionId } from './journal'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'
import { measure, newRuins } from './ruinsState'
import type { RuinsSave } from './ruinsState'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'
import { cool, initialSample, stepSample, warm } from './thermostat'
import { TransportBench } from './TransportBench'
import { WaterBench } from './WaterBench'

const exit = { x: 63, y: 91 }
const bench = { x: 245, y: 95 }
const gate = { x: 502, y: 88 }
const coreExit = { x: 554, y: 88 }
const transport = { x: 372, y: 93 }
const supply = { x: 151, y: 91 }

export function Ruins({ save, update, onBack, onCore, onLab, summary, tech, onUnlockTech, onTravel, onReset }: {
  save: RuinsSave
  update: (save: RuinsSave) => void
  onBack: () => void
  onCore: () => void
  onLab: () => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
}) {
  const [board, setBoard] = useState<'light' | 'heat' | 'transport' | 'water' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [stable, setStable] = useState(false)
  const workbench = useRef<HTMLDivElement>(null)
  const [sample, setSample] = useState(initialSample)
  const sampleRef = useRef(initialSample)
  const wiring = save.heating ?? newRuins.wiring
  const availableHeat = useMemo(() => measure(wiring).heaterPower, [wiring])
  const power = useMemo(() => measure(save.wiring).power, [save.wiring])
  const walker = useWalker(save.x, board !== null || book || mapOpen || techOpen, interact, (x) => update({ ...save, x }))
  const nearby = (x: number) => Math.abs(walker.player.x - x) < 30
  const nearCore = Boolean(save.supplied) && walker.player.x >= 534
  const nearTransport = save.regulated && nearby(transport.x)
  const nearSupply = save.sorted && nearby(supply.x)
  const location = nearby(exit.x) ? '矿车入口' : nearby(bench.x) ? '接线台'
    : nearCore ? '深层通道' : nearby(gate.x) ? '检修门' : nearTransport ? '输送台' : nearSupply ? '供水台' : '遗迹走廊'
  const action = nearby(exit.x) ? '返回洞穴' : nearby(bench.x) ? '打开接线台'
    : nearCore ? '进入深层能源室' : nearby(gate.x) ? save.opened ? '打开温控台' : '检查检修门' : nearTransport ? '打开输送台'
      : nearSupply ? '打开供水台' : undefined

  useEffect(() => {
    if (power < 2 || stable) return
    const clock = new SimulationClock()
    let previous = performance.now()
    let ticks = 0
    let frame = 0
    function step(now: number) {
      ticks += clock.advance(now - previous, 1)
      previous = now
      if (ticks >= 30) setStable(true)
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [power, stable, save.wiring])

  useEffect(() => {
    if (!board || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [board])

  useEffect(() => {
    if (board !== 'heat') return
    const clock = new SimulationClock()
    let previous = performance.now()
    let frame = 0
    function tick(now: number) {
      const steps = clock.advance(now - previous, 1)
      previous = now
      if (steps) {
        let next = sampleRef.current
        for (let i = 0; i < steps; i++) next = stepSample(next, next.demand ? availableHeat : 0, availableHeat > 0)
        sampleRef.current = next
        setSample(next)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [availableHeat, board, wiring])

  function interact() {
    if (!action || board || book || mapOpen || techOpen) return
    walker.halt()
    if (nearby(exit.x)) { onBack(); return }
    if (nearCore) { update({ ...save, x: walker.location() }); onCore(); return }
    if (nearby(bench.x)) { setBoard('light'); return }
    if (nearTransport) { setBoard('transport'); return }
    if (nearSupply) { setBoard('water'); return }
    if (save.opened) { setBoard('heat'); return }
    else if (stable && power >= 2) {
      update({ ...save, x: walker.location(), opened: true })
      setNotice('检修照明恢复，门锁已解除。')
    } else setNotice('检修照明还未稳定，门锁保持关闭。')
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => {
    const wall = c.createLinearGradient(0, 0, 0, 173)
    wall.addColorStop(0, '#101d27')
    wall.addColorStop(1, '#31434b')
    c.fillStyle = wall
    c.fillRect(0, 0, 576, 232)
    const block = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    for (let x = 0; x < 566; x += 94) {
      block('#24353f', x, 25, 88, 137)
      block('#465761', x + 76, 25, 7, 137)
      block('#182c38', x + 4, 55, 66, 3)
    }
    block('#141e26', 0, 172, 576, 60)
    block('#86928c', 0, 172, 576, 3)
    for (let x = 4; x < 576; x += 18) block('#405055', x, 182, 10, 2)
    block('#52626a', 32, 87, 61, 85)
    block('#101d25', 38, 93, 49, 79)
    block('#567887', 43, 158, 38, 4)
    block('#6b7774', 204, 137, 82, 7)
    block('#78878b', 209, 144, 5, 28)
    block('#78878b', 275, 144, 5, 28)
    block('#1a2d3a', 220, 113, 46, 24)
    block('#7aa99f', 226, 118, 33, 11)
    if (save.sorted) {
      block('#4e737e', 119, 113, 24, 59)
      block('#4e737e', 162, 113, 24, 59)
      block('#659cab', 143, 132, 19, 6)
      block('#93c3c6', 124, 124, 14, 23)
      block(save.supplied ? '#78e2b6' : '#355361', 166, 150, 16, 5)
    }
    if (save.regulated) {
      block('#728983', 337, 137, 72, 9)
      block('#3c5055', 342, 146, 8, 26)
      block('#3c5055', 396, 146, 8, 26)
      block('#bb966b', 349, 121, 20, 16)
      block('#77aaa2', 382, 126, 16, 11)
    }
    block('#81928b', 473, 84, 58, 88)
    block('#111e28', 479, 91, 46, 81)
    if (!save.opened) {
      block('#4c656e', 479, 91, 46, 81)
      block('#7c9195', 501, 91, 2, 81)
      block('#b6a079', 508, 135, 8, 3)
    }
    if (power > 0) {
      const light = c.createRadialGradient(501, 70, 1, 501, 70, 72)
      light.addColorStop(0, '#ffdd8d99')
      light.addColorStop(1, '#ffdd8d00')
      c.fillStyle = light
      c.fillRect(425, 0, 151, 151)
    }
    if (save.supplied) {
      block('#4a7f8a', 540, 100, 32, 72)
      block('#102834', 544, 106, 26, 66)
      block('#78e7da', 548, 112, 18, 4)
    }
    block(power > 0 ? '#ffdc8b' : '#4e6268', 491, 63, 21, 5)
  }, [save.opened, save.regulated, save.sorted, save.supplied, power])

  return <main className="valley ruins" aria-labelledby="ruins-title">
    <AdventureHeader
      summary={summary}
      onBook={() => { walker.halt(); setBook(true) }}
      onMap={() => { walker.halt(); setMapOpen(true) }}
      onTech={() => { walker.halt(); setTechOpen(true) }}
      onLab={() => { update({ ...save, x: walker.location() }); onLab() }}
    />
    <div className="valley-content">
      <div className="valley-heading">
        <div><span className="valley-kicker">第二章</span><h1 id="ruins-title">遗迹检修间</h1></div>
        <div className="valley-location" data-testid="ruins-location"><DoorOpen />{location}</div>
      </div>
      <div className="valley-scene">
        <TerrainMap {...walker.player} paint={paint} label="遗迹检修间地图"
          target={save.supplied ? coreExit : save.sorted ? supply : save.regulated ? transport : save.opened || stable ? gate : bench} />
        <WalkingControls walker={walker} label={board ? undefined : action} onInteract={interact} />
      </div>
      <section className="valley-objective ruins-objective" aria-live="polite">
        <h2>{save.supplied ? '自动供水已完成' : save.sorted ? '定量回收已完成' : save.regulated ? '恒温任务已完成' : save.opened ? '检修门已打开' : stable ? '前往检修门' : '恢复检修照明'}</h2>
        {save.supplied && <p>深层冷却水路已接通。向右走到走廊尽头的深层通道，进入深层能源室。</p>}
        {save.sorted && !save.supplied && <p>前往供水台，用液位反馈控制水泵。</p>}
        {save.regulated && !save.sorted && <p>前往输送台，配置送料器、回收器和计数控制。</p>}
        {save.opened && !save.regulated && <p>到检修门旁打开温控台，使样品经历自动启停并保持在目标温度范围。</p>}
        {notice && <p>{notice}</p>}
      </section>
      {board && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
        <div className="ruins-board-header"><h2><Lightbulb /> {board === 'water' ? '自动供水' : board === 'transport' ? '定量回收' : board === 'heat' ? '样品恒温' : '检修照明电路'}</h2>
          <button type="button" onClick={() => {
            if (board === 'heat' && availableHeat > 0 && sample.held >= 120 && !save.regulated) {
              update({ ...save, regulated: true, x: walker.location() })
              setNotice('已自动记录恒温结果，可前往输送台继续探索。')
            }
            setBoard(null)
          }}>关闭接线台</button></div>
        {board === 'heat' && <div className="ruins-tools">
          <span>样品温度 <strong>{sample.temperature.toFixed(1)} °C</strong></span>
          <span>目标 {cool}–{warm} °C</span>
          <span>{availableHeat <= 0 ? '加热回路无电流' : sample.demand ? '温控器请求加热' : '温控器已切断加热器'}</span>
          <button type="button"
            className={availableHeat > 0 && sample.held >= 120 && !save.regulated ? 'ruins-record-ready' : undefined}
            disabled={availableHeat <= 0 || sample.held < 120 || save.regulated}
            onClick={() => {
              update({ ...save, regulated: true, x: walker.location() })
              setBoard(null)
              setNotice('已记录恒温结果，前往输送台继续探索。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}>记录恒温结果</button>
        </div>}
        {board === 'water' ? <WaterBench wiring={save.water ?? newRuins.wiring}
          change={(next) => update({ ...save, water: next, x: walker.location() })}
          completed={!!save.supplied} record={() => {
            update({ ...save, supplied: true, x: walker.location() })
            setBoard(null)
            setNotice('已记录自动供水结果！向右走到走廊尽头的深层通道，进入深层能源室。')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }} />
          : board === 'transport' ? <TransportBench wiring={save.transport ?? newRuins.wiring}
          change={(next) => update({ ...save, transport: next, x: walker.location() })}
          completed={!!save.sorted} record={() => {
            update({ ...save, sorted: true, x: walker.location() })
            setBoard(null)
            setNotice('已记录定量回收结果，前往供水台继续探索。')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }} />
          : <CircuitBoard key={board} wiring={board === 'heat' ? wiring : save.wiring} change={(next) => {
          if (board === 'heat') { update({ ...save, heating: next, x: walker.location() }); return }
          setStable(false)
          update({ ...save, wiring: next, x: walker.location() })
        }} stable={board === 'light' && stable} mode={board} loadOn={sample.demand} />}
      </div>}
    </div>
    {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
    {mapOpen && <RegionMapDialog current="ruins" summary={summary} onTravel={(next) => { setMapOpen(false); onTravel(next) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
    {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
  </main>
}

import { DoorOpen, Lightbulb } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import { AdventureHeader, DiscoveryBook } from './AdventureHeader'
import { CircuitBoard } from './CircuitBoard'
import { measure } from './ruinsState'
import type { RuinsSave } from './ruinsState'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'

const exit = { x: 63, y: 91 }
const bench = { x: 245, y: 95 }
const gate = { x: 502, y: 88 }

export function Ruins({ save, update, onBack, onLab }: {
  save: RuinsSave
  update: (save: RuinsSave) => void
  onBack: () => void
  onLab: () => void
}) {
  const [board, setBoard] = useState(false)
  const [book, setBook] = useState(false)
  const [notice, setNotice] = useState('')
  const [stable, setStable] = useState(false)
  const workbench = useRef<HTMLDivElement>(null)
  const power = useMemo(() => measure(save.wiring).power, [save.wiring])
  const walker = useWalker(save.x, board || book, interact, (x) => update({ ...save, x }))
  const nearby = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = nearby(exit.x) ? '矿车入口' : nearby(bench.x) ? '接线台' : nearby(gate.x) ? '检修门' : '遗迹走廊'
  const action = nearby(exit.x) ? '返回洞穴' : nearby(bench.x) ? '打开接线台' : nearby(gate.x) ? '检查检修门' : undefined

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
    if (board) workbench.current?.focus()
  }, [board])

  function interact() {
    if (!action || board || book) return
    walker.halt()
    if (nearby(exit.x)) { onBack(); return }
    if (nearby(bench.x)) { setBoard(true); return }
    if (save.opened) setNotice('检修门已打开。')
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
    block(power > 0 ? '#ffdc8b' : '#4e6268', 491, 63, 21, 5)
  }, [save.opened, power])

  return <main className="valley ruins" aria-labelledby="ruins-title">
    <AdventureHeader onBook={() => { walker.halt(); setBook(true) }} onLab={() => { update({ ...save, x: walker.location() }); onLab() }} />
    <div className="valley-content">
      <div className="valley-heading">
        <div><h1 id="ruins-title">遗迹检修间</h1></div>
        <div className="valley-location" data-testid="ruins-location"><DoorOpen />{location}</div>
      </div>
      <div className="valley-scene">
        <TerrainMap {...walker.player} paint={paint} label="遗迹检修间地图" target={save.opened ? null : stable ? gate : bench} />
        <WalkingControls walker={walker} label={board ? undefined : action} onInteract={interact} />
      </div>
      <section className="valley-objective ruins-objective" aria-live="polite">
        <h2>{save.opened ? '检修门已打开' : stable ? '前往检修门' : '恢复检修照明'}</h2>
        {notice && <p>{notice}</p>}
      </section>
      {board && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
        <div className="ruins-board-header"><h2><Lightbulb /> 检修照明电路</h2><button type="button" onClick={() => setBoard(false)}>关闭接线台</button></div>
        <CircuitBoard wiring={save.wiring} change={(wiring) => { setStable(false); update({ ...save, wiring, x: walker.location() }) }} stable={stable} />
      </div>}
    </div>
    {book && <DiscoveryBook foundSalt foundCopper foundCircuit={save.opened} close={() => setBook(false)} />}
  </main>
}

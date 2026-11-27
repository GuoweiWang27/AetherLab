import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, FlaskConical, Hammer, Map as MapIcon, ScrollText, Sparkles, X } from 'lucide-react'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import packageInfo from '../../package.json' with { type: 'json' }
import { SimulationClock } from '../engine/clock'
import {
  AnnealingBench,
  BalancingBench,
  CatalysisBench,
  CrystallizationBench,
  DensitySeparationBench,
  DilutionBench,
  DistributionBench,
  TitrationBench,
} from './ChemFoundryBenches'
import { CircuitBoard } from './CircuitBoard'
import { HomeWorkshopDialog } from './HomeWorkshopDialog'
import {
  BinaryEncoderBench,
  HarmonicWaveBench,
  LinearCalibrationBench,
  LogicGateBench,
  RecurrenceBench,
  ShortestPathBench,
} from './MathBenches'
import {
  biomeInfo,
  fogCols,
  fogRows,
  getBiomeAt,
  homeBuildings,
  repairablePois,
  resourceMeta,
  resourceNodes,
  worldHeight,
  worldPois,
  worldWidth,
} from './openWorldData'
import type { ResourceNode, WorldPoi } from './openWorldData'
import { OpenWorldMapDialog } from './OpenWorldMapDialog'
import { renderOpenWorld } from './openWorldRenderer'
import {
  buildHomeFacility,
  getPoiWiring,
  newOpenWorld,
  openWorldTechStats,
  readOpenWorld,
  revealFog,
  saveOpenWorld,
} from './openWorldState'
import type { OpenWorldSave } from './openWorldState'
import { PulseBench } from './PulseBench'
import { measure } from './ruinsState'
import type { Wiring } from './ruinsState'
import { SeparatorDialog } from './SeparatorDialog'
import { SmelterDialog } from './SmelterDialog'
import { cool, initialSample, stepSample, warm } from './thermostat'
import { TransportBench } from './TransportBench'
import { WaterBench } from './WaterBench'

const viewW = 800
const viewH = 440

export function OpenWorld({ onLab }: { onLab: () => void }) {
  const [save, setSave] = useState(readOpenWorld)
  const saveRef = useRef(save)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const workbenchRef = useRef<HTMLDivElement>(null)
  const loreDialogRef = useRef<HTMLDialogElement>(null)

  const posRef = useRef({ x: save.x, y: save.y })
  const facingRef = useRef({ x: 0, y: 1 })
  const stepPhaseRef = useRef(0)
  const keysRef = useRef(new Set<string>())
  const padRef = useRef({ x: 0, y: 0 })

  const [playerPos, setPlayerPos] = useState({ x: save.x, y: save.y })
  const [activePoi, setActivePoi] = useState<WorldPoi | null>(null)
  const [lorePoi, setLorePoi] = useState<WorldPoi | null>(null)
  const [homeOpen, setHomeOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [toast, setToast] = useState('自由漫游模式：WASD / 方向键任意探索四方生态，Shift 加速，靠近地标按 E 交互。')

  // State for ruins-style inline circuit benches (light & heat)
  const [lightStable, setLightStable] = useState(false)
  const [sample, setSample] = useState(initialSample)
  const sampleRef = useRef(initialSample)

  const modal = activePoi !== null || lorePoi !== null || homeOpen || mapOpen

  function commit(next: OpenWorldSave) {
    saveRef.current = next
    setSave(next)
    saveOpenWorld(next)
  }

  // Find closest interactable POI or resource node
  const nearby = useMemo(() => {
    let bestPoi: { poi: WorldPoi; dist: number } | null = null
    for (const poi of worldPois) {
      const dist = Math.hypot(poi.x - playerPos.x, poi.y - playerPos.y)
      const range = poi.kind === 'home' ? 76 : 56
      if (dist <= range && (!bestPoi || dist < bestPoi.dist)) bestPoi = { poi, dist }
    }
    if (bestPoi) return { type: 'poi' as const, item: bestPoi.poi }

    let bestRes: { node: ResourceNode; dist: number } | null = null
    for (const node of resourceNodes) {
      if (save.harvested.includes(node.id)) continue
      const dist = Math.hypot(node.x - playerPos.x, node.y - playerPos.y)
      if (dist <= 46 && (!bestRes || dist < bestRes.dist)) bestRes = { node, dist }
    }
    if (bestRes) return { type: 'resource' as const, item: bestRes.node }
    return null
  }, [playerPos, save.harvested])

  const nearbyId = nearby ? nearby.item.id : null
  const biome = getBiomeAt(playerPos.x, playerPos.y)
  const tech = useMemo(() => openWorldTechStats(save), [save])
  const explorePct = Math.round((save.explored.length / (fogCols * fogRows)) * 100)

  const activeWiring = activePoi ? getPoiWiring(save, activePoi.id) : getPoiWiring(save, 'r-light')
  const lightPower = useMemo(() => (activePoi?.kind === 'light' ? measure(activeWiring).power : 0), [activePoi?.kind, activeWiring])
  const heatPower = useMemo(() => (activePoi?.kind === 'heat' ? measure(activeWiring).heaterPower : 0), [activePoi?.kind, activeWiring])

  useEffect(() => {
    if (activePoi?.kind !== 'light' || lightPower < 2 || lightStable) return
    const clock = new SimulationClock()
    let prev = performance.now()
    let ticks = 0
    let frame = 0
    function step(now: number) {
      ticks += clock.advance(now - prev, 1)
      prev = now
      if (ticks >= 30) setLightStable(true)
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [activePoi?.kind, lightPower, lightStable])

  useEffect(() => {
    if (activePoi?.kind !== 'heat') return
    const clock = new SimulationClock()
    let prev = performance.now()
    let frame = 0
    function step(now: number) {
      const steps = clock.advance(now - prev, 1)
      prev = now
      if (steps) {
        let next = sampleRef.current
        for (let i = 0; i < steps; i++) next = stepSample(next, next.demand ? heatPower : 0, heatPower > 0)
        sampleRef.current = next
        setSample(next)
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [activePoi?.kind, heatPower])

  useEffect(() => {
    if (!activePoi || activePoi.kind === 'separator' || activePoi.kind === 'smelter') return
    workbenchRef.current?.focus({ preventScroll: true })
    workbenchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [activePoi])

  useEffect(() => {
    if (lorePoi) loreDialogRef.current?.showModal()
  }, [lorePoi])

  function markRepaired(poi: WorldPoi) {
    const already = saveRef.current.repaired.includes(poi.id)
    const explored = revealFog(saveRef.current.explored, poi.x, poi.y, 400)
    const repaired = already ? saveRef.current.repaired : [...saveRef.current.repaired, poi.id]
    commit({ ...saveRef.current, x: posRef.current.x, y: posRef.current.y, explored, repaired })
    setActivePoi(null)
    setToast(already ? `已完成「${poi.name}」复测。` : `已修复「${poi.name}」！获得 +1 科技点并点亮周围大片迷雾！`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function updatePoiWiring(poiId: string, next: Wiring) {
    if (poiId === 'r-light') setLightStable(false)
    commit({
      ...saveRef.current,
      wirings: { ...saveRef.current.wirings, [poiId]: next },
    })
  }

  function interact() {
    if (modal || !nearby) return
    keysRef.current.clear()
    padRef.current = { x: 0, y: 0 }
    if (nearby.type === 'resource') {
      const node = nearby.item
      const meta = resourceMeta[node.resource]
      const next: OpenWorldSave = {
        ...saveRef.current,
        x: posRef.current.x,
        y: posRef.current.y,
        harvested: [...saveRef.current.harvested, node.id],
        inventory: {
          ...saveRef.current.inventory,
          [node.resource]: saveRef.current.inventory[node.resource] + 1,
        },
      }
      commit(next)
      setToast(`采集到 ${meta.name} ×1（背包现有 ${next.inventory[node.resource]} 份）。可带回自宅建造设施！`)
      return
    }
    const poi = nearby.item
    if (poi.kind === 'home') {
      setHomeOpen(true)
      return
    }
    if (poi.kind === 'lore') {
      if (!saveRef.current.loreRead.includes(poi.id)) {
        commit({ ...saveRef.current, loreRead: [...saveRef.current.loreRead, poi.id] })
      }
      setLorePoi(poi)
      return
    }
    setLightStable(false)
    sampleRef.current = initialSample
    setSample(initialSample)
    setActivePoi(poi)
  }

  // Keyboard bindings
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (modal || event.altKey || event.ctrlKey || event.metaKey) return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
      event.preventDefault()
      keysRef.current.add(event.code)
    }
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault()
      interact()
    }
    if (event.code === 'KeyM' && !event.repeat) {
      event.preventDefault()
      keysRef.current.clear()
      setMapOpen(true)
    }
  })

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyDown(e)
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.code)
    const blur = () => { keysRef.current.clear(); padRef.current = { x: 0, y: 0 } }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  // Main 60fps open-world movement & Canvas render loop
  useEffect(() => {
    let frame = 0
    let prev = performance.now()
    let lastSaveTime = prev

    function loop(now: number) {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now

      let dx = padRef.current.x
      let dy = padRef.current.y
      if (!modal) {
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dx -= 1
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dx += 1
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) dy -= 1
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) dy += 1
      } else {
        dx = 0
        dy = 0
      }

      const walking = dx !== 0 || dy !== 0
      if (walking) {
        const len = Math.hypot(dx, dy)
        const nx = dx / len
        const ny = dy / len
        const sprint = keysRef.current.has('ShiftLeft') || keysRef.current.has('ShiftRight') ? 1.6 : 1
        const speed = 215 * sprint
        const nextX = Math.max(40, Math.min(worldWidth - 40, posRef.current.x + nx * speed * dt))
        const nextY = Math.max(40, Math.min(worldHeight - 40, posRef.current.y + ny * speed * dt))
        posRef.current = { x: nextX, y: nextY }
        facingRef.current = { x: nx, y: ny }
        stepPhaseRef.current += dt

        const revealed = revealFog(saveRef.current.explored, nextX, nextY, 250)
        if (revealed !== saveRef.current.explored) {
          const updated = { ...saveRef.current, x: Math.round(nextX), y: Math.round(nextY), explored: revealed }
          saveRef.current = updated
          setSave(updated)
          saveOpenWorld(updated)
        } else if (now - lastSaveTime > 600) {
          lastSaveTime = now
          saveOpenWorld({ ...saveRef.current, x: Math.round(nextX), y: Math.round(nextY) })
        }
        setPlayerPos({ x: Math.round(nextX), y: Math.round(nextY) })
      }

      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) {
        renderOpenWorld(ctx, viewW, viewH, {
          playerX: posRef.current.x,
          playerY: posRef.current.y,
          facingX: facingRef.current.x,
          facingY: facingRef.current.y,
          walking,
          stepPhase: stepPhaseRef.current,
          save: saveRef.current,
          nearbyId,
        })
      }

      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [modal, nearbyId])

  function teleport(x: number, y: number, label: string) {
    posRef.current = { x, y }
    setPlayerPos({ x, y })
    const explored = revealFog(saveRef.current.explored, x, y, 250)
    commit({ ...saveRef.current, x, y, explored })
    setMapOpen(false)
    setToast(`已快速移动至「${label}」。`)
  }

  function resetWorld() {
    posRef.current = { x: newOpenWorld.x, y: newOpenWorld.y }
    setPlayerPos({ x: newOpenWorld.x, y: newOpenWorld.y })
    commit(newOpenWorld)
    setMapOpen(false)
    setToast('已重置开放世界，欢迎回到自宅重新启程！')
  }

  const interactLabel = !nearby
    ? undefined
    : nearby.type === 'resource'
      ? `采集${resourceMeta[nearby.item.resource].name}`
      : nearby.item.kind === 'home'
        ? '进入自宅工坊'
        : nearby.item.kind === 'lore'
          ? `阅读${nearby.item.name}`
          : `打开${nearby.item.name}`

  function startPad(e: React.PointerEvent<HTMLButtonElement>, dx: number, dy: number) {
    if (modal || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    padRef.current = { x: dx, y: dy }
  }

  function stopPad() {
    padRef.current = { x: 0, y: 0 }
  }

  return (
    <main className="valley openworld" aria-labelledby="ow-title">
      <header className="valley-header">
        <div className="valley-brand">
          <span><Compass /></span>
          <div><strong>AetherLab</strong><small>开放世界探索 · v{packageInfo.version}</small></div>
        </div>
        <div className="valley-nav">
          <span className="adventure-badge" data-testid="ow-progress">探索 {explorePct}% · 修复 {save.repaired.length}/{repairablePois.length}</span>
          <button type="button" className={tech.available > 0 ? 'tech-ready-btn' : undefined} onClick={() => setHomeOpen(true)}>
            <Hammer /> 自宅工坊 ({tech.available} 科技点)
          </button>
          <button type="button" onClick={() => setMapOpen(true)}><MapIcon /> 全景地图 (M)</button>
          <button type="button" onClick={() => { saveOpenWorld({ ...saveRef.current, x: Math.round(posRef.current.x), y: Math.round(posRef.current.y) }); onLab() }}>
            <FlaskConical /> 自由实验室
          </button>
        </div>
      </header>

      <div className="valley-content">
        <div className="valley-heading">
          <div>
            <span className="valley-kicker">自由漫游 · 无强制主线</span>
            <h1 id="ow-title">{biomeInfo[biome].name}</h1>
          </div>
          <div className="valley-location" data-testid="ow-location">
            <Compass />
            {nearby ? (nearby.type === 'resource' ? resourceMeta[nearby.item.resource].name : nearby.item.name) : `(${playerPos.x}, ${playerPos.y})`}
          </div>
        </div>

        <div className="valley-scene">
          <canvas
            ref={canvasRef}
            className="openworld-canvas"
            width={viewW}
            height={viewH}
            role="img"
            aria-label="以太河谷俯视角开放世界地图"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              const cx = (e.clientX - box.left) * (viewW / box.width)
              const cy = (e.clientY - box.top) * (viewH / box.height)
              // Click top-right minimap to open full map
              if (cx >= viewW - 160 && cy <= 128) setMapOpen(true)
            }}
          />
          <div className="valley-controls" aria-label="开放世界控制">
            <div className="ow-dpad">
              <button type="button" aria-label="向西移动" onPointerDown={(e) => startPad(e, -1, 0)} onPointerUp={stopPad} onPointerCancel={stopPad} onLostPointerCapture={stopPad}><ArrowLeft /></button>
              <button type="button" aria-label="向北移动" onPointerDown={(e) => startPad(e, 0, -1)} onPointerUp={stopPad} onPointerCancel={stopPad} onLostPointerCapture={stopPad}><ArrowUp /></button>
              <button type="button" aria-label="向南移动" onPointerDown={(e) => startPad(e, 0, 1)} onPointerUp={stopPad} onPointerCancel={stopPad} onLostPointerCapture={stopPad}><ArrowDown /></button>
              <button type="button" aria-label="向东移动" onPointerDown={(e) => startPad(e, 1, 0)} onPointerUp={stopPad} onPointerCancel={stopPad} onLostPointerCapture={stopPad}><ArrowRight /></button>
            </div>
            <button type="button" className="valley-interact" disabled={!interactLabel} onClick={() => interact()}>
              <kbd>E</kbd>{interactLabel ?? '自由漫游中 · 靠近任意地标或矿点交互'}
            </button>
          </div>
        </div>

        <div className="valley-details">
          <section className="valley-objective" aria-live="polite">
            <span className="valley-kicker">探索动态</span>
            <p className="valley-notice" style={{ marginTop: 6 }}>{toast}</p>
            {nearby?.type === 'poi' && <p style={{ marginTop: 4 }}>{nearby.item.subtitle}</p>}
          </section>
          <section className="valley-pack">
            <span className="valley-kicker">自宅与背包</span>
            <p>
              已建自宅设施 <b>{save.buildings.length}/{homeBuildings.length}</b> · 可用科技点 <b>{tech.available}</b>
            </p>
            <div className="valley-keys">
              <kbd>WASD</kbd> 四向漫游 · <kbd>Shift</kbd> 疾跑 · <kbd>M</kbd> 全景地图
            </div>
          </section>
        </div>

        {/* Inline station workbench for all non-dialog stations */}
        {activePoi && activePoi.kind !== 'separator' && activePoi.kind !== 'smelter' && (
          <div className="ruins-workbench" ref={workbenchRef} tabIndex={-1}>
            <div className="ruins-board-header">
              <h2><Sparkles /> {activePoi.name}</h2>
              <button type="button" onClick={() => setActivePoi(null)}>关闭装置</button>
            </div>

            {activePoi.kind === 'light' && (
              <>
                <div className="ruins-tools">
                  <span>检修灯状态：<strong>{lightStable ? '已稳定点亮' : lightPower >= 2 ? '正在稳定中...' : '未点亮'}</strong></span>
                  <button type="button" className={lightStable && !save.repaired.includes(activePoi.id) ? 'ruins-record-ready' : undefined}
                    disabled={!lightStable} onClick={() => markRepaired(activePoi)}>记录照明修复</button>
                </div>
                <CircuitBoard wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} stable={lightStable} mode="light" />
              </>
            )}

            {activePoi.kind === 'heat' && (
              <>
                <div className="ruins-tools">
                  <span>样品温度 <strong>{sample.temperature.toFixed(1)} °C</strong></span>
                  <span>目标 {cool}–{warm} °C</span>
                  <span>{heatPower <= 0 ? '加热回路无电流' : sample.demand ? '温控器请求加热' : '温控器已切断加热器'}</span>
                  <button type="button" className={heatPower > 0 && sample.held >= 120 ? 'ruins-record-ready' : undefined}
                    disabled={heatPower <= 0 || sample.held < 120} onClick={() => markRepaired(activePoi)}>记录恒温结果</button>
                </div>
                <CircuitBoard wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} mode="heat" loadOn={sample.demand} />
              </>
            )}

            {activePoi.kind === 'transport' && (
              <TransportBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)}
                completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />
            )}
            {activePoi.kind === 'water' && (
              <WaterBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)}
                completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />
            )}
            {activePoi.kind === 'pulse' && (
              <PulseBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)}
                completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />
            )}
            {activePoi.kind === 'anneal' && <AnnealingBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'distribution' && (
              <DistributionBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)}
                completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />
            )}
            {activePoi.kind === 'linear' && <LinearCalibrationBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'wave' && <HarmonicWaveBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'gates' && <LogicGateBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'binary' && <BinaryEncoderBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'graph' && <ShortestPathBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'recurrence' && <RecurrenceBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'density' && <DensitySeparationBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'crystal' && <CrystallizationBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'dilution' && <DilutionBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'catalysis' && <CatalysisBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'titration' && <TitrationBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'balance' && <BalancingBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
          </div>
        )}
      </div>

      {/* Modal stations */}
      {activePoi?.kind === 'separator' && (
        <SeparatorDialog close={() => setActivePoi(null)} collect={() => markRepaired(activePoi)} />
      )}
      {activePoi?.kind === 'smelter' && (
        <SmelterDialog close={() => setActivePoi(null)} collect={() => markRepaired(activePoi)} />
      )}

      {/* Home Workshop */}
      {homeOpen && (
        <HomeWorkshopDialog
          save={save}
          onBuild={(id) => {
            const next = buildHomeFacility(saveRef.current, id)
            commit(next)
            const name = homeBuildings.find((b) => b.id === id)?.name ?? '设施'
            setToast(`已在自宅庭院建成「${name}」！`)
          }}
          onLab={onLab}
          close={() => setHomeOpen(false)}
        />
      )}

      {/* Full World Fog Map */}
      {mapOpen && (
        <OpenWorldMapDialog save={save} onTeleport={teleport} onReset={resetWorld} close={() => setMapOpen(false)} />
      )}

      {/* Lore Tablet Dialog */}
      {lorePoi && (
        <dialog ref={loreDialogRef} className="valley-dialog" aria-labelledby="lore-dialog-title" onClose={() => setLorePoi(null)}>
          <header>
            <div><span className="valley-kicker">野外石碑 · {biomeInfo[lorePoi.biome].name}</span><h2 id="lore-dialog-title">{lorePoi.name}</h2></div>
            <form method="dialog"><button className="valley-icon" aria-label="关闭石碑"><X /></button></form>
          </header>
          <p style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}><ScrollText style={{ flexShrink: 0, marginTop: 3 }} /><span>{lorePoi.loreText}</span></p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">收起石碑</button></form>
        </dialog>
      )}
    </main>
  )
}

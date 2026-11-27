import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Compass, FlaskConical, Hammer, Map as MapIcon, Navigation, ScrollText, Sparkles, X } from 'lucide-react'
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
import { OpenWorld3DScene, paintMinimapOverlay } from './OpenWorld3D'
import {
  biomeInfo,
  getBiomeAt,
  homeBuildings,
  resourceMeta,
  resourceNodes,
  worldHeight,
  worldPois,
  worldWidth,
} from './openWorldData'
import type { ResourceNode, WorldPoi } from './openWorldData'
import { OpenWorldMapDialog } from './OpenWorldMapDialog'
import { compassDirection, computeOpenWorldQuests } from './openWorldQuests'
import type { QuestBranchId } from './openWorldQuests'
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

const viewW = 960
const viewH = 520

export function OpenWorld({ onLab }: { onLab: () => void }) {
  const [save, setSave] = useState(readOpenWorld)
  const saveRef = useRef(save)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const minimapRef = useRef<HTMLCanvasElement>(null)
  const workbenchRef = useRef<HTMLDivElement>(null)
  const loreDialogRef = useRef<HTMLDialogElement>(null)

  const posRef = useRef({ x: save.x, y: save.y })
  const facingAngleRef = useRef(0)
  const stepPhaseRef = useRef(0)
  const cameraYawRef = useRef(0)
  const cameraDistRef = useRef(18.5)
  const dragCamRef = useRef<{ pointer: number; lastX: number } | null>(null)
  const keysRef = useRef(new Set<string>())
  const padRef = useRef({ x: 0, y: 0 })

  const [playerPos, setPlayerPos] = useState({ x: save.x, y: save.y })
  const [activePoi, setActivePoi] = useState<WorldPoi | null>(null)
  const [lorePoi, setLorePoi] = useState<WorldPoi | null>(null)
  const [homeOpen, setHomeOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [trackerOpen, setTrackerOpen] = useState(true)
  const [trackedBranch, setTrackedBranch] = useState<QuestBranchId | null>('home')
  const [toast, setToast] = useState('3D 开放世界：WASD 漫游 · 鼠标拖动旋转视角 · 滚轮缩放 · 左侧可随时切换追踪五大支线。')

  const [lightStable, setLightStable] = useState(false)
  const [sample, setSample] = useState(initialSample)
  const sampleRef = useRef(initialSample)

  const modal = activePoi !== null || lorePoi !== null || homeOpen || mapOpen

  function commit(next: OpenWorldSave) {
    saveRef.current = next
    setSave(next)
    saveOpenWorld(next)
  }

  const nearby = useMemo(() => {
    let bestPoi: { poi: WorldPoi; dist: number } | null = null
    for (const poi of worldPois) {
      const dist = Math.hypot(poi.x - playerPos.x, poi.y - playerPos.y)
      const range = poi.kind === 'home' ? 80 : 60
      if (dist <= range && (!bestPoi || dist < bestPoi.dist)) bestPoi = { poi, dist }
    }
    if (bestPoi) return { type: 'poi' as const, item: bestPoi.poi }

    let bestRes: { node: ResourceNode; dist: number } | null = null
    for (const node of resourceNodes) {
      if (save.harvested.includes(node.id)) continue
      const dist = Math.hypot(node.x - playerPos.x, node.y - playerPos.y)
      if (dist <= 50 && (!bestRes || dist < bestRes.dist)) bestRes = { node, dist }
    }
    if (bestRes) return { type: 'resource' as const, item: bestRes.node }
    return null
  }, [playerPos, save.harvested])

  const nearbyId = nearby ? nearby.item.id : null
  const biome = getBiomeAt(playerPos.x, playerPos.y)
  const tech = useMemo(() => openWorldTechStats(save), [save])
  const quests = useMemo(() => computeOpenWorldQuests({ ...save, x: playerPos.x, y: playerPos.y }), [save, playerPos])

  const activeBranchInfo = trackedBranch ? quests.branches.find((b) => b.id === trackedBranch) ?? null : null
  const trackedTarget = useMemo(() => (
    activeBranchInfo?.nextTarget
      ? { x: activeBranchInfo.nextTarget.x, y: activeBranchInfo.nextTarget.y, color: activeBranchInfo.color }
      : null
  ), [activeBranchInfo])
  const trackedRef = useRef(trackedTarget)
  useEffect(() => { trackedRef.current = trackedTarget }, [trackedTarget])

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
    commit({ ...saveRef.current, wirings: { ...saveRef.current.wirings, [poiId]: next } })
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
        inventory: { ...saveRef.current.inventory, [node.resource]: saveRef.current.inventory[node.resource] + 1 },
      }
      commit(next)
      setToast(`采集到 ${meta.name} ×1（背包现有 ${next.inventory[node.resource]} 份）。可带回自宅建造设施！`)
      return
    }
    const poi = nearby.item
    if (poi.kind === 'home') { setHomeOpen(true); return }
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

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (modal || event.altKey || event.ctrlKey || event.metaKey) return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
      event.preventDefault()
      keysRef.current.add(event.code)
    }
    if (event.code === 'KeyE' && !event.repeat) { event.preventDefault(); interact() }
    if (event.code === 'KeyM' && !event.repeat) { event.preventDefault(); keysRef.current.clear(); setMapOpen(true) }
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

  // Main 3D WebGL (with 2D fallback) loop
  const modalRef = useRef(modal)
  const nearbyIdRef = useRef(nearbyId)
  useEffect(() => { modalRef.current = modal }, [modal])
  useEffect(() => { nearbyIdRef.current = nearbyId }, [nearbyId])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let scene3d: OpenWorld3DScene | null = null
    try {
      scene3d = new OpenWorld3DScene(canvas, viewW, viewH)
    } catch {
      scene3d = null
    }

    let frame = 0
    let prev = performance.now()
    let lastSaveTime = prev

    function loop(now: number) {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now

      let ix = padRef.current.x
      let iy = padRef.current.y
      if (!modalRef.current) {
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) ix -= 1
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) ix += 1
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) iy -= 1
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) iy += 1
      } else {
        ix = 0
        iy = 0
      }

      const walking = ix !== 0 || iy !== 0
      if (walking) {
        const len = Math.hypot(ix, iy)
        const lx = ix / len
        const ly = iy / len
        // Align movement with camera orbit yaw
        const yaw = scene3d ? cameraYawRef.current : 0
        const wxDir = lx * Math.cos(yaw) + ly * Math.sin(yaw)
        const wyDir = -lx * Math.sin(yaw) + ly * Math.cos(yaw)
        const sprint = keysRef.current.has('ShiftLeft') || keysRef.current.has('ShiftRight') ? 1.65 : 1
        const speed = 220 * sprint
        const nextX = Math.max(40, Math.min(worldWidth - 40, posRef.current.x + wxDir * speed * dt))
        const nextY = Math.max(40, Math.min(worldHeight - 40, posRef.current.y + wyDir * speed * dt))
        posRef.current = { x: nextX, y: nextY }
        facingAngleRef.current = Math.atan2(wxDir, wyDir)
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

      if (scene3d) {
        scene3d.render(dt, {
          playerX: posRef.current.x,
          playerY: posRef.current.y,
          facingAngle: facingAngleRef.current,
          walking,
          stepPhase: stepPhaseRef.current,
          cameraYaw: cameraYawRef.current,
          cameraDist: cameraDistRef.current,
          save: saveRef.current,
          nearbyId: nearbyIdRef.current,
          trackedTarget: trackedRef.current,
        })
      } else {
        const ctx = canvas?.getContext('2d')
        if (ctx) {
          renderOpenWorld(ctx, viewW, viewH, {
            playerX: posRef.current.x,
            playerY: posRef.current.y,
            facingX: Math.sin(facingAngleRef.current),
            facingY: Math.cos(facingAngleRef.current),
            walking,
            stepPhase: stepPhaseRef.current,
            save: saveRef.current,
            nearbyId: nearbyIdRef.current,
          })
        }
      }

      const mmCtx = minimapRef.current?.getContext('2d')
      if (mmCtx) {
        paintMinimapOverlay(mmCtx, 148, 111, posRef.current.x, posRef.current.y, saveRef.current, trackedRef.current)
      }

      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      scene3d?.dispose()
    }
  }, [])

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

  function stopPad() { padRef.current = { x: 0, y: 0 } }

  const trackedCompass = activeBranchInfo?.nextTarget
    ? compassDirection(playerPos.x, playerPos.y, activeBranchInfo.nextTarget.x, activeBranchInfo.nextTarget.y)
    : null

  return (
    <main className="valley openworld" aria-labelledby="ow-title">
      <header className="valley-header">
        <div className="valley-brand">
          <span><Compass /></span>
          <div><strong>AetherLab</strong><small>3D 开放世界探索 · v{packageInfo.version}</small></div>
        </div>
        <div className="valley-nav">
          <span className="adventure-badge" data-testid="ow-progress">总进度 {quests.overallPercent}% · 修复 {quests.repairedCount}/{quests.repairedTotal}</span>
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
            <span className="valley-kicker">3D 开放世界 · 自由漫游与大支线</span>
            <h1 id="ow-title">{biomeInfo[biome].name}</h1>
          </div>
          <div className="valley-location" data-testid="ow-location">
            <Compass />
            {nearby ? (nearby.type === 'resource' ? resourceMeta[nearby.item.resource].name : nearby.item.name) : `(${playerPos.x}, ${playerPos.y})`}
          </div>
        </div>

        <div className="valley-scene ow-stage">
          <canvas
            ref={canvasRef}
            className="openworld-canvas"
            width={viewW}
            height={viewH}
            role="img"
            aria-label="以太河谷俯视角开放世界地图"
            onPointerDown={(e) => {
              if (modal) return
              e.currentTarget.setPointerCapture(e.pointerId)
              dragCamRef.current = { pointer: e.pointerId, lastX: e.clientX }
            }}
            onPointerMove={(e) => {
              const drag = dragCamRef.current
              if (!drag || drag.pointer !== e.pointerId) return
              const delta = e.clientX - drag.lastX
              drag.lastX = e.clientX
              cameraYawRef.current -= delta * 0.008
            }}
            onPointerUp={(e) => {
              if (dragCamRef.current?.pointer === e.pointerId) dragCamRef.current = null
            }}
            onPointerCancel={() => { dragCamRef.current = null }}
            onWheel={(e) => {
              cameraDistRef.current = Math.max(11, Math.min(30, cameraDistRef.current + e.deltaY * 0.015))
            }}
          />

          {/* Top-left glassmorphism Quest & Overall Progress HUD */}
          <aside className="ow-quest-hud" aria-label="探索进度与大支线">
            <div className="ow-quest-head">
              <div>
                <strong>世界进度 {quests.overallPercent}%</strong>
                <div className="ow-progress-track"><span style={{ width: `${quests.overallPercent}%` }} /></div>
              </div>
              <button type="button" className="valley-icon" aria-label={trackerOpen ? '收起支线面板' : '展开支线面板'} onClick={() => setTrackerOpen(!trackerOpen)}>
                {trackerOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
            {trackerOpen && (
              <>
                <div className="ow-branch-list">
                  {quests.branches.map((branch) => {
                    const active = trackedBranch === branch.id
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        className="ow-branch-item"
                        data-tracked={active}
                        data-done={branch.done}
                        onClick={() => setTrackedBranch(active ? null : branch.id)}
                      >
                        <div className="ow-branch-row">
                          <span><i style={{ background: branch.color }} /> {branch.title} <small>({branch.direction})</small></span>
                          <b>{branch.completed}/{branch.total}</b>
                        </div>
                        <div className="ow-branch-bar"><span style={{ width: `${(branch.completed / branch.total) * 100}%`, background: branch.color }} /></div>
                      </button>
                    )
                  })}
                </div>
                {activeBranchInfo?.nextTarget && trackedCompass ? (
                  <div className="ow-next-hint">
                    <Navigation size={13} style={{ color: activeBranchInfo.color, flexShrink: 0 }} />
                    <span>当前指引：<strong>{activeBranchInfo.nextTarget.name}</strong> · {trackedCompass.dir} {trackedCompass.dist}m</span>
                  </div>
                ) : (
                  <div className="ow-next-hint">
                    <span>{trackedBranch ? '该支线已全部完成！可切换其他支线或自由探索。' : '已关闭指引（自由漫游模式），点击上方任意支线可开启方向罗盘。'}</span>
                  </div>
                )}
              </>
            )}
          </aside>

          {/* Top-right 2D Minimap Overlay */}
          <button type="button" className="ow-minimap-btn" aria-label="打开全景迷雾地图" title="点击打开全景地图 (M)" onClick={() => setMapOpen(true)}>
            <canvas ref={minimapRef} width={148} height={111} />
            <span>探索 {quests.explorePercent}% · 点开全图</span>
          </button>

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
            <span className="valley-kicker">自宅与操控</span>
            <p>已建自宅设施 <b>{save.buildings.length}/{homeBuildings.length}</b> · 可用科技点 <b>{tech.available}</b></p>
            <div className="valley-keys">
              <kbd>WASD</kbd> 移动 · <kbd>Shift</kbd> 疾跑 · 拖动旋转3D视角 · 滚轮缩放
            </div>
          </section>
        </div>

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
            {activePoi.kind === 'transport' && <TransportBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'water' && <WaterBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'pulse' && <PulseBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'anneal' && <AnnealingBench completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
            {activePoi.kind === 'distribution' && <DistributionBench wiring={activeWiring} change={(next) => updatePoiWiring(activePoi.id, next)} completed={save.repaired.includes(activePoi.id)} record={() => markRepaired(activePoi)} />}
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

      {activePoi?.kind === 'separator' && <SeparatorDialog close={() => setActivePoi(null)} collect={() => markRepaired(activePoi)} />}
      {activePoi?.kind === 'smelter' && <SmelterDialog close={() => setActivePoi(null)} collect={() => markRepaired(activePoi)} />}
      {homeOpen && (
        <HomeWorkshopDialog
          save={save}
          onBuild={(id) => {
            const next = buildHomeFacility(saveRef.current, id)
            commit(next)
            setToast(`已在自宅庭院建成「${homeBuildings.find((b) => b.id === id)?.name ?? '设施'}」！`)
          }}
          onLab={onLab}
          close={() => setHomeOpen(false)}
        />
      )}
      {mapOpen && <OpenWorldMapDialog save={save} onTeleport={teleport} onReset={resetWorld} close={() => setMapOpen(false)} />}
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

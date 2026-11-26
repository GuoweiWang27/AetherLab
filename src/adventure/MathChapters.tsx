import { Check, Cpu, ScrollText, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
import type { ExplorationSummary, RegionId } from './journal'
import { paintLogicRelay, paintObservatory, paintSchedulerHub } from './landscape'
import { BinaryEncoderBench, HarmonicWaveBench, LinearCalibrationBench, LogicGateBench, RecurrenceBench, ShortestPathBench } from './MathBenches'
import { isLogicRelayComplete, isObservatoryComplete, isSchedulerComplete } from './mathState'
import type { MathBranchSave } from './mathState'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'

interface SharedMathProps {
  save: MathBranchSave
  update: (next: MathBranchSave) => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
  onLab: () => void
}

// M1: Observatory
export function Observatory({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedMathProps) {
  const [bench, setBench] = useState<'linear' | 'wave' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const done = isObservatoryComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen
  const walker = useWalker(save.observatoryX, modal, interact, (x) => update({ ...save, observatoryX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '河谷通道' : near(210) ? '线性标定台' : near(370) ? '谐波合成台' : near(518) ? '中继站入口' : '观测塔长廊'
  const action = near(56) ? '返回河谷' : near(210) ? '打开线性标定台' : near(370) ? '打开谐波合成台'
    : near(518) ? (done ? '前往逻辑中继站' : '检查中继站入口') : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, observatoryX: walker.location() }); onTravel('valley'); return }
    if (near(210)) { setBench('linear'); return }
    if (near(370)) { setBench('wave'); return }
    if (near(518)) {
      if (done) { update({ ...save, observatoryX: walker.location() }); onTravel('logic') }
      else setNotice('需要先完成线性标定与谐波合成两项校准，才能解锁通往逻辑中继站的通道。')
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintObservatory(c, save.linearSolved, save.waveSolved), [save.linearSolved, save.waveSolved])
  const target = !save.linearSolved ? { x: 210, y: 88 } : !save.waveSolved ? { x: 370, y: 82 } : { x: 518, y: 74 }

  return (
    <main className="valley math-region" aria-labelledby="obs-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, observatoryX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 M1 · 数学与逻辑控制</span><h1 id="obs-title">观测塔校准台</h1></div>
          <div className="valley-location" data-testid="math-location"><Cpu />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="观测塔校准台地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '观测塔校准已完成' : !save.linearSolved ? '完成一次函数线性标定' : '完成正弦谐波叠加匹配'}</h2>
          <p>{done ? '已获得 2 科技点！向右进入中继站入口前往逻辑中继站，或打开顶部「科技树」点亮自宅实验。'
            : !save.linearSolved ? '走到线性标定台按 E，求出正确的斜率 k 与偏移 b。' : '走到谐波合成台按 E，匹配两路正弦波的频率与振幅。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'linear' ? '线性标定台 · y = kx + b' : '谐波合成台 · 正弦叠加'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'linear'
            ? <LinearCalibrationBench completed={save.linearSolved} record={() => {
              update({ ...save, linearSolved: true, observatoryX: walker.location() })
              setBench(null)
              setNotice('线性标定完成，获得 +1 科技点！请继续前往谐波合成台。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />
            : <HarmonicWaveBench completed={save.waveSolved} record={() => {
              update({ ...save, waveSolved: true, observatoryX: walker.location() })
              setBench(null)
              setNotice('谐波合成完成，获得 +1 科技点！中继站入口现已开启。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="observatory" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
    </main>
  )
}

// M2: Logic Relay
export function LogicRelay({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedMathProps) {
  const [bench, setBench] = useState<'gates' | 'binary' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const done = isLogicRelayComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen
  const walker = useWalker(save.logicX, modal, interact, (x) => update({ ...save, logicX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '观测塔通道' : near(215) ? '逻辑门阵列台' : near(372) ? '二进制编码门' : near(518) ? '中枢入口' : '中继走廊'
  const action = near(56) ? '返回观测塔' : near(215) ? '打开逻辑门阵列' : near(372) ? '打开二进制编码器'
    : near(518) ? (done ? '前往递归调度中枢' : '检查中枢入口') : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, logicX: walker.location() }); onTravel('observatory'); return }
    if (near(215)) { setBench('gates'); return }
    if (near(372)) { setBench('binary'); return }
    if (near(518)) {
      if (done) { update({ ...save, logicX: walker.location() }); onTravel('scheduler') }
      else setNotice('需要先完成布尔联锁与二进制校验两项任务，才能打开递归调度中枢入口。')
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintLogicRelay(c, save.gatesSolved, save.binarySolved), [save.gatesSolved, save.binarySolved])
  const target = !save.gatesSolved ? { x: 215, y: 98 } : !save.binarySolved ? { x: 372, y: 102 } : { x: 518, y: 74 }

  return (
    <main className="valley math-region" aria-labelledby="logic-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, logicX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 M2 · 数学与逻辑控制</span><h1 id="logic-title">逻辑中继站</h1></div>
          <div className="valley-location" data-testid="math-location"><Cpu />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="逻辑中继站地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '逻辑中继站已完成' : !save.gatesSolved ? '搭建布尔联锁真值表' : '完成 4 位二进制与偶校验'}</h2>
          <p>{done ? '数字中继全部上线！向右进入中枢入口前往「递归调度中枢」。'
            : !save.gatesSolved ? '走到逻辑门阵列台按 E，配置两级门电路满足全部 8 组真值表。' : '走到二进制编码门按 E，连续完成 3 组指令的二进制与偶校验编码。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'gates' ? '布尔逻辑门阵列' : '二进制权重与偶校验编码器'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'gates'
            ? <LogicGateBench completed={save.gatesSolved} record={() => {
              update({ ...save, gatesSolved: true, logicX: walker.location() })
              setBench(null)
              setNotice('布尔联锁已通过，获得 +1 科技点！请前往二进制编码门。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />
            : <BinaryEncoderBench completed={save.binarySolved} record={() => {
              update({ ...save, binarySolved: true, logicX: walker.location() })
              setBench(null)
              setNotice('二进制编码校验完成，获得 +1 科技点！中枢入口现已开启。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="logic" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
    </main>
  )
}

// M3: Scheduler Hub
export function SchedulerHub({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedMathProps) {
  const [bench, setBench] = useState<'graph' | 'recurrence' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const noteDialog = useRef<HTMLDialogElement>(null)
  const endingDialog = useRef<HTMLDialogElement>(null)
  const done = isSchedulerComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen || noteOpen || ending
  const walker = useWalker(save.schedulerX, modal, interact, (x) => update({ ...save, schedulerX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '中继站通道' : near(205) ? '管网最短路沙盘' : near(356) ? '递推稳态主控台' : near(504) ? '算法手记台' : '调度中枢大厅'
  const action = near(56) ? '返回逻辑中继站' : near(205) ? '打开最短路沙盘' : near(356) ? '打开递推主控台' : near(504) ? '阅读算法手记' : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])

  useEffect(() => { if (noteOpen) noteDialog.current?.showModal() }, [noteOpen])
  useEffect(() => { if (ending) endingDialog.current?.showModal() }, [ending])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, schedulerX: walker.location() }); onTravel('logic'); return }
    if (near(205)) { setBench('graph'); return }
    if (near(356)) { setBench('recurrence'); return }
    if (near(504)) {
      if (!save.mathNoteRead) update({ ...save, mathNoteRead: true, schedulerX: walker.location() })
      setNoteOpen(true)
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintSchedulerHub(c, save.graphSolved, save.recurrenceSolved), [save.graphSolved, save.recurrenceSolved])
  const target = !save.graphSolved ? { x: 205, y: 108 } : !save.recurrenceSolved ? { x: 356, y: 98 } : !save.mathNoteRead ? { x: 504, y: 112 } : null

  return (
    <main className="valley math-region" aria-labelledby="sched-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, schedulerX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 M3 · 数学与逻辑控制</span><h1 id="sched-title">递归调度中枢</h1></div>
          <div className="valley-location" data-testid="math-location"><Cpu />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="递归调度中枢地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '数学与逻辑主线已完成' : !save.graphSolved ? '求解 6 节点最优调度路径' : '配置线性递推稳态收敛'}</h2>
          <p>{done ? '恭喜通关主线 M！你可以打开「科技树」消耗科技点点亮自宅实验，或打开「探索地图」切换到物理主线。'
            : !save.graphSolved ? '走到管网最短路沙盘按 E，找出总损耗最小的路径。' : '走到递推稳态主控台按 E，调节参数使系统稳定收敛到 100.0。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'graph' ? '管网最短路沙盘（图论）' : '递推稳态主控台 · x(n+1) = a·x(n) + c'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'graph'
            ? <ShortestPathBench completed={save.graphSolved} record={() => {
              const next = { ...save, graphSolved: true, schedulerX: walker.location() }
              update(next)
              setBench(null)
              setNotice('最短路径优化完成，获得 +1 科技点！请前往递推稳态主控台。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
              if (next.recurrenceSolved) setEnding(true)
            }} />
            : <RecurrenceBench completed={save.recurrenceSolved} record={() => {
              const next = { ...save, recurrenceSolved: true, schedulerX: walker.location() }
              update(next)
              setBench(null)
              setNotice('递推稳态收敛完成，获得 +1 科技点！数学与逻辑主线全部达标。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
              if (next.graphSolved) setEnding(true)
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="scheduler" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}

      {noteOpen && (
        <dialog ref={noteDialog} className="valley-dialog" aria-labelledby="math-note-title" onClose={() => setNoteOpen(false)}>
          <header><div><span className="valley-kicker">数学线手记 · 档案 #M3</span><h2 id="math-note-title">算法中枢手记</h2></div><ScrollText /></header>
          <p>“一次函数决定传感器是否诚实，正弦叠加解释周期世界的韵律，布尔代数守住设备的安全底线，图论与递推不动点则让复杂网络在有限资源内收敛到稳定状态。”</p>
          <p>“用你点亮的科技点回到自宅实验室，试试把这些控制思想用到真实粒子世界里吧。”</p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">收起手记</button></form>
        </dialog>
      )}

      {ending && (
        <dialog ref={endingDialog} className="valley-dialog" aria-labelledby="math-ending-title" onClose={() => setEnding(false)}>
          <header><div><span className="valley-kicker">主线 M 通关</span><h2 id="math-ending-title">数学与逻辑控制线已完成</h2></div><Check /></header>
          <p>你已打通观测塔、逻辑中继站与递归调度中枢全部 6 项核心数理实验，累计为数学线点亮 6 点科技！</p>
          <p>可以打开「科技树」解锁自宅实验蓝图，或在「探索地图」前往物理与工程线继续冒险。</p>
          <form method="dialog" className="valley-dialog-actions">
            <button>留在这里</button>
            <button type="button" className="valley-primary" onClick={() => { setEnding(false); setTechOpen(true) }}>打开科技树</button>
          </form>
        </dialog>
      )}
    </main>
  )
}

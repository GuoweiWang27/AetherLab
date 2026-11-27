import { Check, Flame, FlaskConical, ScrollText, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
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
import { isFoundryComplete, isGreenhouseComplete, isTitrationComplete, isWetlandComplete } from './chemState'
import type { ChemBranchSave, FoundrySave } from './chemState'
import type { ExplorationSummary, RegionId } from './journal'
import { paintFoundry, paintGreenhouse, paintTitrationLab, paintWetland } from './landscape'
import { newRuins } from './ruinsState'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'

interface SharedChemProps {
  save: ChemBranchSave
  update: (next: ChemBranchSave) => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
  onLab: () => void
}

// C1: Salt Wetland
export function SaltWetland({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedChemProps) {
  const [bench, setBench] = useState<'density' | 'crystal' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const done = isWetlandComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen
  const walker = useWalker(save.wetlandX, modal, interact, (x) => update({ ...save, wetlandX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '河谷通道' : near(210) ? '密度分层台' : near(370) ? '重结晶槽' : near(518) ? '培育站入口' : '盐碱湿地栈道'
  const action = near(56) ? '返回河谷' : near(210) ? '打开密度分层台' : near(370) ? '打开结晶控制台'
    : near(518) ? (done ? '前往催化培育站' : '检查培育站入口') : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, wetlandX: walker.location() }); onTravel('valley'); return }
    if (near(210)) { setBench('density'); return }
    if (near(370)) { setBench('crystal'); return }
    if (near(518)) {
      if (done) { update({ ...save, wetlandX: walker.location() }); onTravel('greenhouse') }
      else setNotice('需先完成密度分层与重结晶提纯，才能进入催化培育站。')
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintWetland(c, save.densitySolved, save.crystalSolved), [save.densitySolved, save.crystalSolved])
  const target = !save.densitySolved ? { x: 210, y: 92 } : !save.crystalSolved ? { x: 370, y: 102 } : { x: 518, y: 74 }

  return (
    <main className="valley chem-region" aria-labelledby="wetland-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, wetlandX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 C1 · 化学与物质转化</span><h1 id="wetland-title">盐碱湿地</h1></div>
          <div className="valley-location" data-testid="chem-location"><FlaskConical />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="盐碱湿地地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '盐碱湿地任务已完成' : !save.densitySolved ? '分离三相混合卤水' : '完成降温重结晶提纯'}</h2>
          <p>{done ? '已获得 2 科技点！向右进入培育站入口前往「催化培育站」。'
            : !save.densitySolved ? '走到密度分层台按 E，静置并按密度分离燃料油、盐水与细沙。' : '走到重结晶槽按 E，利用溶解度温差析出高纯晶体。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'density' ? '三相密度分层台' : '溶解度与重结晶控制台'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'density'
            ? <DensitySeparationBench completed={save.densitySolved} record={() => {
              update({ ...save, densitySolved: true, wetlandX: walker.location() })
              setBench(null)
              setNotice('密度分层完成，获得 +1 科技点！请前往重结晶槽。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />
            : <CrystallizationBench completed={save.crystalSolved} record={() => {
              update({ ...save, crystalSolved: true, wetlandX: walker.location() })
              setBench(null)
              setNotice('重结晶提纯完成，获得 +1 科技点！培育站入口已开启。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="wetland" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
    </main>
  )
}

// C2: Catalyst Greenhouse
export function CatalystGreenhouse({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedChemProps) {
  const [bench, setBench] = useState<'dilution' | 'catalysis' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const done = isGreenhouseComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen
  const walker = useWalker(save.greenhouseX, modal, interact, (x) => update({ ...save, greenhouseX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '湿地通道' : near(215) ? '浓度配液台' : near(372) ? '催化反应釜' : near(518) ? '滴定室入口' : '培育温室走廊'
  const action = near(56) ? '返回盐碱湿地' : near(215) ? '打开浓度配液台' : near(372) ? '打开催化反应釜'
    : near(518) ? (done ? '前往酸碱滴定室' : '检查滴定室入口') : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, greenhouseX: walker.location() }); onTravel('wetland'); return }
    if (near(215)) { setBench('dilution'); return }
    if (near(372)) { setBench('catalysis'); return }
    if (near(518)) {
      if (done) { update({ ...save, greenhouseX: walker.location() }); onTravel('titration') }
      else setNotice('需先完成溶液配比稀释与催化产率实验，才能进入酸碱滴定室。')
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintGreenhouse(c, save.dilutionSolved, save.catalysisSolved), [save.dilutionSolved, save.catalysisSolved])
  const target = !save.dilutionSolved ? { x: 215, y: 102 } : !save.catalysisSolved ? { x: 372, y: 96 } : { x: 518, y: 74 }

  return (
    <main className="valley chem-region" aria-labelledby="gh-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, greenhouseX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 C2 · 化学与物质转化</span><h1 id="gh-title">催化培育站</h1></div>
          <div className="valley-location" data-testid="chem-location"><FlaskConical />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="催化培育站地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '催化培育站已完成' : !save.dilutionSolved ? '精准稀释目标培养液' : '协同催化提升反应产率'}</h2>
          <p>{done ? '催化培养液已就绪！向右进入滴定室入口前往「酸碱滴定室」。'
            : !save.dilutionSolved ? '走到浓度配液台按 E，配制 100 mL、6.0% 浓度的培养液。' : '走到催化反应釜按 E，结合催化晶体与温和温控获得高产率。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'dilution' ? '溶液配比与稀释台' : '催化反应速率与活化能台'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'dilution'
            ? <DilutionBench completed={save.dilutionSolved} record={() => {
              update({ ...save, dilutionSolved: true, greenhouseX: walker.location() })
              setBench(null)
              setNotice('配液完成，获得 +1 科技点！请前往催化反应釜。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />
            : <CatalysisBench completed={save.catalysisSolved} record={() => {
              update({ ...save, catalysisSolved: true, greenhouseX: walker.location() })
              setBench(null)
              setNotice('催化反应达标，获得 +1 科技点！滴定室入口已开启。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="greenhouse" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
    </main>
  )
}

// C3: Titration Lab
export function TitrationLab({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: SharedChemProps) {
  const [bench, setBench] = useState<'titration' | 'balance' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const noteDialog = useRef<HTMLDialogElement>(null)
  const endingDialog = useRef<HTMLDialogElement>(null)
  const done = isTitrationComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen || noteOpen || ending
  const walker = useWalker(save.titrationX, modal, interact, (x) => update({ ...save, titrationX: x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '培育站通道' : near(205) ? '酸碱滴定台' : near(356) ? '计量配平台' : near(504) ? '化学手记台' : '滴定实验室'
  const action = near(56) ? '返回催化培育站' : near(205) ? '打开酸碱滴定台' : near(356) ? '打开计量配平台' : near(504) ? '阅读化学手记' : undefined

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
    if (near(56)) { update({ ...save, titrationX: walker.location() }); onTravel('greenhouse'); return }
    if (near(205)) { setBench('titration'); return }
    if (near(356)) { setBench('balance'); return }
    if (near(504)) {
      if (!save.chemNoteRead) update({ ...save, chemNoteRead: true, titrationX: walker.location() })
      setNoteOpen(true)
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintTitrationLab(c, save.titrationSolved, save.balanceSolved), [save.titrationSolved, save.balanceSolved])
  const target = !save.titrationSolved ? { x: 205, y: 84 } : !save.balanceSolved ? { x: 356, y: 100 } : !save.chemNoteRead ? { x: 504, y: 112 } : null

  return (
    <main className="valley chem-region" aria-labelledby="titr-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, titrationX: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 C3 · 化学与物质转化</span><h1 id="titr-title">酸碱滴定室</h1></div>
          <div className="valley-location" data-testid="chem-location"><FlaskConical />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="酸碱滴定室地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '化学与物质主线已完成' : !save.titrationSolved ? '完成酸碱中和精准滴定' : '配平化学计量方程式'}</h2>
          <p>{done ? '恭喜通关主线 C！可阅读右侧化学手记，或打开「科技树」点亮自宅化学实验。'
            : !save.titrationSolved ? '走到酸碱滴定台按 E，精准滴定至中性等当点。' : '走到计量配平台按 E，配平两条核心反应方程式。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'titration' ? '酸碱中和滴定台' : '质量守恒配平台'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'titration'
            ? <TitrationBench completed={save.titrationSolved} record={() => {
              const next = { ...save, titrationSolved: true, titrationX: walker.location() }
              update(next)
              setBench(null)
              setNotice('酸碱滴定完成，获得 +1 科技点！请前往计量配平台。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
              if (next.balanceSolved) setEnding(true)
            }} />
            : <BalancingBench completed={save.balanceSolved} record={() => {
              const next = { ...save, balanceSolved: true, titrationX: walker.location() }
              update(next)
              setBench(null)
              setNotice('化学配平完成，获得 +1 科技点！化学与物质主线全部达标。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
              if (next.titrationSolved) setEnding(true)
            }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="titration" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}

      {noteOpen && (
        <dialog ref={noteDialog} className="valley-dialog" aria-labelledby="chem-note-title" onClose={() => setNoteOpen(false)}>
          <header><div><span className="valley-kicker">化学线手记 · 档案 #C3</span><h2 id="chem-note-title">物质转化手记</h2></div><ScrollText /></header>
          <p>“从盐碱湿地的三相分层与重结晶，到温室的浓度守恒与催化降能垒，再到滴定突跃与原子配平——物质世界的每一次转化都严格服从守恒与平衡。”</p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">收起手记</button></form>
        </dialog>
      )}

      {ending && (
        <dialog ref={endingDialog} className="valley-dialog" aria-labelledby="chem-ending-title" onClose={() => setEnding(false)}>
          <header><div><span className="valley-kicker">主线 C 通关</span><h2 id="chem-ending-title">化学与物质转化线已完成</h2></div><Check /></header>
          <p>你已打通盐碱湿地、催化培育站与酸碱滴定室全部 6 项化学实验，累计为化学线点亮 6 点科技！</p>
          <form method="dialog" className="valley-dialog-actions">
            <button>留在这里</button>
            <button type="button" className="valley-primary" onClick={() => { setEnding(false); setTechOpen(true) }}>打开科技树</button>
          </form>
        </dialog>
      )}
    </main>
  )
}

// P4: Geothermal Foundry (Physics branch expansion)
export function GeothermalFoundry({ save, update, summary, tech, onUnlockTech, onTravel, onReset, onLab }: {
  save: FoundrySave
  update: (next: FoundrySave) => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
  onLab: () => void
}) {
  const [bench, setBench] = useState<'anneal' | 'dist' | null>(null)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const noteDialog = useRef<HTMLDialogElement>(null)
  const done = isFoundryComplete(save)

  const modal = bench !== null || book || mapOpen || techOpen || noteOpen
  const walker = useWalker(save.x, modal, interact, (x) => update({ ...save, x }))
  const near = (x: number) => Math.abs(walker.player.x - x) < 30
  const location = near(56) ? '洞穴通道' : near(210) ? '玻璃退火炉' : near(362) ? '稳压配电盘' : near(504) ? '工坊手记台' : '地热炼炉走廊'
  const action = near(56) ? '返回铜矿洞穴' : near(210) ? '打开玻璃退火炉' : near(362) ? '打开稳压配电盘' : near(504) ? '阅读工坊手记' : undefined

  useEffect(() => {
    if (!bench || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bench])
  useEffect(() => { if (noteOpen) noteDialog.current?.showModal() }, [noteOpen])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (near(56)) { update({ ...save, x: walker.location() }); onTravel('cave'); return }
    if (near(210)) { setBench('anneal'); return }
    if (near(362)) { setBench('dist'); return }
    if (near(504)) {
      if (!save.foundryNoteRead) update({ ...save, foundryNoteRead: true, x: walker.location() })
      setNoteOpen(true)
    }
  }

  const paint = useCallback((c: CanvasRenderingContext2D) => paintFoundry(c, save.annealSolved, save.distributionSolved), [save.annealSolved, save.distributionSolved])
  const target = !save.annealSolved ? { x: 210, y: 94 } : !save.distributionSolved ? { x: 362, y: 98 } : !save.foundryNoteRead ? { x: 504, y: 112 } : null

  return (
    <main className="valley foundry-region" aria-labelledby="foundry-title">
      <AdventureHeader summary={summary} onBook={() => { walker.halt(); setBook(true) }} onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }} onLab={() => { update({ ...save, x: walker.location() }); onLab() }} />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">主线 P4 · 物理与工程扩展</span><h1 id="foundry-title">地热炼炉坊</h1></div>
          <div className="valley-location" data-testid="foundry-location"><Flame />{location}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="地热炼炉坊地图" target={target} />
          <WalkingControls walker={walker} label={bench ? undefined : action} onInteract={interact} />
        </div>
        <section className="valley-objective ruins-objective" aria-live="polite">
          <h2>{done ? '地热炼炉坊已完成' : !save.annealSolved ? '熔融石英并控温退火' : '配置保险丝限流配电'}</h2>
          <p>{done ? '耐热观察窗与稳压配电全部就绪！可阅读工坊手记或前往遗迹与深层能源室。'
            : !save.annealSolved ? '走到玻璃退火炉按 E，控制熔融温度、退火保温区与冷速避免炸裂。' : '走到稳压配电盘按 E，在 2.5 A 保险丝上限内为两台 6 Ω 设备安全配电。'}</p>
          {notice && <p className="valley-notice">{notice}</p>}
        </section>
        {bench && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> {bench === 'anneal' ? '玻璃熔融与退火炉' : '串并联保险丝配电盘'}</h2>
            <button type="button" onClick={() => setBench(null)}>关闭实验台</button>
          </div>
          {bench === 'anneal'
            ? <AnnealingBench completed={save.annealSolved} record={() => {
              update({ ...save, annealSolved: true, x: walker.location() })
              setBench(null)
              setNotice('玻璃退火成功，获得 +1 科技点！请前往稳压配电盘。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }} />
            : <DistributionBench
              wiring={save.wiring ?? newRuins.wiring}
              change={(next) => update({ ...save, wiring: next, x: walker.location() })}
              completed={save.distributionSolved}
              record={() => {
                update({ ...save, distributionSolved: true, x: walker.location() })
                setBench(null)
                setNotice('稳压配电达标，获得 +1 科技点！地热炼炉坊全部完工。')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }} />}
        </div>}
      </div>
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="foundry" summary={summary} onTravel={(r) => { setMapOpen(false); onTravel(r) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}

      {noteOpen && (
        <dialog ref={noteDialog} className="valley-dialog" aria-labelledby="foundry-note-title" onClose={() => setNoteOpen(false)}>
          <header><div><span className="valley-kicker">物理线手记 · 档案 #P4</span><h2 id="foundry-note-title">地热工坊手记</h2></div><ScrollText /></header>
          <p>“高温成型只是第一步，退火决定材料能否承受温差冲击；而电力系统设计则永远是在负载功率与过流保护之间寻找最佳平衡点。”</p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">收起手记</button></form>
        </dialog>
      )}
    </main>
  )
}

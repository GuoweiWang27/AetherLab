import { Check, Cpu, ScrollText, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
import { corePlaces, nearbyCorePlace } from './coreState'
import type { CoreSave } from './coreState'
import type { ExplorationSummary, RegionId } from './journal'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'
import { paintCore } from './landscape'
import { PulseBench } from './PulseBench'
import { newRuins } from './ruinsState'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'

export function Core({ save, update, onBack, onLab, summary, tech, onUnlockTech, onTravel, onReset }: {
  save: CoreSave
  update: (save: CoreSave) => void
  onBack: () => void
  onLab: () => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
}) {
  const [benchOpen, setBenchOpen] = useState(false)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [notice, setNotice] = useState('')
  const workbench = useRef<HTMLDivElement>(null)
  const archiveDialog = useRef<HTMLDialogElement>(null)
  const endingDialog = useRef<HTMLDialogElement>(null)

  const modal = benchOpen || book || mapOpen || techOpen || archiveOpen || ending
  const walker = useWalker(save.x, modal, interact, (x) => update({ ...save, x }))
  const place = nearbyCorePlace(walker.player.x)

  const action = place === 'exit' ? '返回遗迹'
    : place === 'crystal' ? (save.crystal ? '观察晶体脉' : '采集催化晶体')
      : place === 'relay' ? '打开脉冲中继台'
        : place === 'core' ? (save.activated ? '检查以太核心' : save.crystal && save.charged ? '装入晶体并启动核心' : '查看以太核心')
          : place === 'archive' ? '阅读观测日志'
            : undefined

  useEffect(() => {
    if (!benchOpen || !workbench.current) return
    workbench.current.focus({ preventScroll: true })
    workbench.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [benchOpen])

  useEffect(() => {
    if (archiveOpen) archiveDialog.current?.showModal()
  }, [archiveOpen])

  useEffect(() => {
    if (ending) endingDialog.current?.showModal()
  }, [ending])

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (place === 'exit') { onBack(); return }
    if (place === 'crystal') {
      if (!save.crystal) {
        update({ ...save, x: walker.location(), crystal: true })
        setNotice('采到一块高纯度催化晶体。它可用于稳定以太核心的反应腔。')
      } else {
        setNotice('晶体脉仍在微弱发光，随身已有足够的催化晶体。')
      }
      return
    }
    if (place === 'relay') { setBenchOpen(true); return }
    if (place === 'archive') {
      if (!save.logRead) update({ ...save, x: walker.location(), logRead: true })
      setArchiveOpen(true)
      return
    }
    if (place === 'core') {
      if (save.activated) {
        setNotice('以太核心稳定运转中，整座地下设施的能源回路已全面恢复。')
      } else if (save.crystal && save.charged) {
        update({ ...save, x: walker.location(), activated: true })
        setNotice('催化晶体就位，以太核心已点亮！')
        setEnding(true)
      } else if (!save.crystal && !save.charged) {
        setNotice('核心处于休眠状态：需要先采集催化晶体，并在脉冲中继台完成安全充能。')
      } else if (!save.crystal) {
        setNotice('核心能量已蓄满，但反应腔缺少一块催化晶体。')
      } else {
        setNotice('催化晶体已备齐，请先到脉冲中继台完成 100% 安全充能。')
      }
    }
  }

  const paint = useCallback(
    (c: CanvasRenderingContext2D) => paintCore(c, save.crystal, save.charged, save.activated),
    [save.activated, save.charged, save.crystal],
  )

  const target = !save.crystal ? corePlaces.crystal
    : !save.charged ? corePlaces.relay
      : !save.activated ? corePlaces.core
        : !save.logRead ? corePlaces.archive
          : null

  const objectiveTitle = save.activated
    ? (save.logRead ? '深层能源室已全面激活' : '阅读旧日观测日志')
    : save.crystal && save.charged
      ? '启动以太核心柱'
      : save.crystal
        ? '在脉冲中继台安全充能'
        : '采集深层催化晶体'

  const objectiveHint = save.activated
    ? (save.logRead ? '全线探索主线已完成！你可以在探索地图中重温各章节，或返回自由实验室。' : '核心已稳定运转。走到最右侧的观测日志台，补全最后的探索档案。')
    : save.crystal && save.charged
      ? '前往以太核心柱，装入催化晶体并激活深层能源。'
      : save.crystal
        ? '前往脉冲中继台，接线并用定时脉冲在不超温的前提下充满核心。'
        : '向东走到发光的催化晶体脉，采集一份高纯度催化晶体。'

  return (
    <main className="valley core" aria-labelledby="core-title">
      <AdventureHeader
        summary={summary}
        onBook={() => { walker.halt(); setBook(true) }}
        onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }}
        onLab={() => { update({ ...save, x: walker.location() }); onLab() }}
      />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">第三章</span><h1 id="core-title">深层能源室</h1></div>
          <div className="valley-location" data-testid="core-location"><Cpu />{place ? corePlaces[place].name : '能源室通道'}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="深层能源室地图" target={target} />
          <WalkingControls walker={walker} label={benchOpen ? undefined : action} onInteract={interact} />
        </div>
        <div className="valley-details">
          <section className="valley-objective" aria-live="polite">
            <span className="valley-kicker">{save.activated ? '主线达成' : '当前目标'}</span>
            <h2>{objectiveTitle}</h2>
            <p>{objectiveHint}</p>
            {notice && <p className="valley-notice">{notice}</p>}
          </section>
          <section className="valley-pack">
            <span className="valley-kicker">随身材料与状态</span>
            <p>
              盐 <b>×1</b>
              {save.crystal && !save.activated && <> · 催化晶体 <b>×1</b></>}
              {save.charged && <> · 核心蓄能 <b>100%</b></>}
            </p>
            <div className="valley-keys">
              成就 {summary.achievementCount}/{summary.achievements.length} · 图鉴 {summary.discoveryCount}/{summary.discoveryTotal}
            </div>
          </section>
        </div>

        {benchOpen && <div className="ruins-workbench" ref={workbench} tabIndex={-1}>
          <div className="ruins-board-header">
            <h2><Sparkles /> 定时脉冲中继台</h2>
            <button type="button" onClick={() => setBenchOpen(false)}>关闭中继台</button>
          </div>
          <PulseBench
            wiring={save.pulse ?? newRuins.wiring}
            change={(next) => update({ ...save, pulse: next, x: walker.location() })}
            completed={save.charged}
            record={(cleanRun) => {
              update({
                ...save,
                charged: true,
                cleanCharge: save.cleanCharge || cleanRun,
                x: walker.location(),
              })
              setBenchOpen(false)
              setNotice('已记录充能结果！前往以太核心柱装入催化晶体并激活核心。')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </div>}
      </div>

      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="core" summary={summary} onTravel={(region) => { setMapOpen(false); onTravel(region) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}

      {archiveOpen && (
        <dialog ref={archiveDialog} className="valley-dialog" aria-labelledby="archive-title" onClose={() => setArchiveOpen(false)}>
          <header>
            <div><span className="valley-kicker">旧日手记 · 档案 #09</span><h2 id="archive-title">深层能源室观测日志</h2></div>
            <ScrollText />
          </header>
          <p>“河谷的蒸馏站、洞穴的铜铸炉、遗迹的自动供水与恒温回路，原本都是为了给这座深层核心提供稳定的冷却水与标定样品。”</p>
          <p>“连续大电流充能会让核心温度迅速突破 85 °C。我们最终改用定时脉冲控制占空比，让每一轮充能后都有足够散热窗口。如果你读到了这份日志，说明整条实验链路已经重新接通。”</p>
          <form method="dialog" className="valley-dialog-actions">
            <button className="valley-primary">收起日志</button>
          </form>
        </dialog>
      )}

      {ending && (
        <dialog ref={endingDialog} className="valley-dialog" aria-labelledby="core-ending-title" onClose={() => setEnding(false)}>
          <header>
            <div><span className="valley-kicker">探索终章</span><h2 id="core-ending-title">以太核心已重燃</h2></div>
            <Check />
          </header>
          <p>催化晶体稳住了核心反应腔，脉冲充能回路平稳运转。从河谷蒸馏、洞穴冶炼到遗迹自动化与深层脉冲控制，你已打通整条探索主线。</p>
          <p>你可以打开「发现图鉴」查看已收集的流程、成就与附加挑战，或随时回到「自由实验室」自由实验。</p>
          <form method="dialog" className="valley-dialog-actions">
            <button>留在能源室</button>
            <button type="button" className="valley-primary" onClick={() => { setEnding(false); setBook(true) }}>查看图鉴与成就</button>
          </form>
        </dialog>
      )}
    </main>
  )
}

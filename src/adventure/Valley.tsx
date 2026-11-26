import { Check, Mountain } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { fieldAction, nearbyPlace, objectives, places } from './progress'
import type { Place, Stage, ValleySave } from './progress'
import { SeparatorDialog } from './SeparatorDialog'
import { TerrainMap } from './TerrainMap'
import { paintTerrain } from './landscape'
import { useWalker, WalkingControls } from './Walking'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
import type { ExplorationSummary, RegionId } from './journal'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'

const targetByStage: Record<Stage, Place | null> = { survey: 'station', collect: 'pool', process: 'station', deliver: 'station', cave: 'cave', complete: null }
const markers = { station: { x: places.station.x, y: 87 }, pool: { x: places.pool.x, y: 143 }, cave: { x: places.cave.x, y: 86 } }
const results: Record<Stage, string> = {
  survey: '',
  collect: '供水中断。终端记录提到东侧浅滩还能采到盐水。',
  process: '已采集一瓶盐水。带回实验站，试着把两种成分分开。',
  deliver: '分离流程已记入图鉴。把这一瓶淡水交给供水终端。',
  cave: '实验站恢复供水，备用水轮启动。通往洞穴的闸门通电了。',
  complete: '你打开了洞穴入口，并保留了一份盐作为下一段探索的材料。',
}

export function Valley({ save, onSave, onLab, onCave, summary, tech, onUnlockTech, onTravel, onReset }: {
  save: ValleySave
  onSave: (save: ValleySave) => void
  onLab: () => void
  onCave: () => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
}) {
  const { stage } = save
  const [notice, setNotice] = useState('')
  const [separating, setSeparating] = useState(false)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const completion = useRef<HTMLDialogElement>(null)
  const modal = separating || book || mapOpen || techOpen || ending
  const walker = useWalker(save.x, modal, interact, (x) => onSave({ stage, x }))
  const nearby = nearbyPlace(walker.player.x)
  const action = fieldAction(stage, nearby)
  const objective = objectives[stage]
  const caveOpen = stage === 'complete'
  const cavePowered = stage === 'cave' || caveOpen
  const discovered = stage === 'deliver' || cavePowered
  const paint = useCallback((context: CanvasRenderingContext2D) => paintTerrain(context, cavePowered, caveOpen), [cavePowered, caveOpen])
  const marker = targetByStage[stage]

  function advance(next: Stage) {
    onSave({ stage: next, x: walker.location() })
    setNotice(results[next])
  }

  function interact() {
    if (!action || modal) return
    walker.halt()
    if (action.next) {
      advance(action.next)
      if (action.next === 'complete') setEnding(true)
      return
    }
    if (stage === 'process' && nearby === 'station') setSeparating(true)
    else if (nearby === 'station') setNotice(cavePowered ? '供水正常。东边洞穴入口已通电。' : '采样线索指向河谷东侧的浅滩。')
    else if (nearby === 'pool') setNotice('水面泛着淡绿，边缘留下了盐的白色沉积。')
    else if (nearby === 'cave') {
      if (caveOpen) enterCave()
      else setNotice('入口终端缺电。先恢复实验站供水。')
    }
  }

  useEffect(() => {
    if (ending) completion.current?.showModal()
  }, [ending])

  function enterCave() {
    onSave({ stage, x: walker.location() })
    onCave()
  }

  const region = nearby ? places[nearby].name : '河谷小径'

  return (
    <main className="valley" aria-labelledby="valley-title">
      <AdventureHeader
        summary={summary}
        onBook={() => { walker.halt(); setBook(true) }}
        onMap={() => { walker.halt(); setMapOpen(true) }}
        onTech={() => { walker.halt(); setTechOpen(true) }}
        onLab={() => { onSave({ stage, x: walker.location() }); onLab() }}
      />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">序章</span><h1 id="valley-title">河谷实验站</h1></div>
          <div className="valley-location" data-testid="valley-location"><Mountain />{region}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walker.player} paint={paint} label="河谷地图" wet={walker.player.x > 259 && walker.player.x < 378} target={marker ? markers[marker] : null} />
          <WalkingControls walker={walker} label={action?.label} onInteract={interact} />
        </div>
        <div className="valley-details">
          <section className="valley-objective" aria-live="polite">
            <span className="valley-kicker">{stage === 'complete' ? '已完成' : '当前目标'}</span>
            <h2>{objective.title}</h2><p>{objective.hint}</p>
            {notice && <p className="valley-notice">{notice}</p>}
          </section>
          <section className="valley-pack">
            <span className="valley-kicker">随身材料</span>
            {stage === 'process' ? <p>盐水样本 <b>×1</b></p> : discovered ? <p>{stage === 'deliver' && <>淡水 <b>×1</b> <span>·</span> </>}盐 <b>×1</b></p> : <p>空</p>}
            <div className="valley-keys"><kbd>A</kbd> <kbd>D</kbd> 或方向键移动</div>
          </section>
        </div>
      </div>

      {separating && <SeparatorDialog close={() => setSeparating(false)} collect={() => { setSeparating(false); advance('deliver') }} />}
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="valley" summary={summary} onTravel={(next) => { setMapOpen(false); onTravel(next) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
      {ending && (
        <dialog ref={completion} className="valley-dialog" aria-labelledby="completion-title" onClose={() => setEnding(false)}>
          <header><div><span className="valley-kicker">洞穴入口</span><h2 id="completion-title">河谷序章已完成</h2></div><Check /></header>
          <p>{results.complete}</p><p>走进洞穴，寻找铜矿并修复深处的轨道。</p>
          <form method="dialog" className="valley-dialog-actions"><button>返回河谷</button><button type="button" className="valley-primary" onClick={enterCave}>进入洞穴</button></form>
        </dialog>
      )}
    </main>
  )
}

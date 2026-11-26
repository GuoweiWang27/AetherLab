import { Check, Pickaxe } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdventureHeader, DiscoveryBook, RegionMapDialog } from './AdventureHeader'
import { caveAction, caveObjectives, cavePlaces, nearbyCavePlace } from './caveProgress'
import type { CaveSave, CaveStage } from './caveProgress'
import type { ExplorationSummary, RegionId } from './journal'
import { TechTreeDialog } from './TechTreeDialog'
import type { TechId, TechSave } from './techTree'
import { paintCave } from './landscape'
import { SmelterDialog } from './SmelterDialog'
import { TerrainMap } from './TerrainMap'
import { useWalker, WalkingControls } from './Walking'

const discoveries: Record<CaveStage, string> = {
  ore: '',
  coal: '采到一份铜矿。集齐燃料后就能试试旧熔炼台。',
  smelt: '煤和铜矿都已备齐，往前找到旧熔炼台。',
  repair: '铜件已冷却，铸造流程已记入图鉴。',
  done: '铜件装进拉杆后，挡住矿车轨道的闸门打开了。',
}

export function Cave({ save, onSave, onLab, onRuins, summary, tech, onUnlockTech, onTravel, onReset }: {
  save: CaveSave
  onSave: (save: CaveSave) => void
  onLab: () => void
  onRuins: () => void
  summary: ExplorationSummary
  tech: TechSave
  onUnlockTech: (id: TechId) => void
  onTravel: (region: RegionId) => void
  onReset: () => void
}) {
  const [notice, setNotice] = useState('')
  const [smelting, setSmelting] = useState(false)
  const [book, setBook] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const endingDialog = useRef<HTMLDialogElement>(null)
  const { stage } = save
  const walking = useWalker(save.x, smelting || book || mapOpen || techOpen || ending, interact, (x) => onSave({ ...save, x }))
  const place = nearbyCavePlace(walking.player.x)
  const action = caveAction(stage, place)
  const objective = caveObjectives[stage]
  const hasOre = stage !== 'ore'
  const hasCoal = stage !== 'ore' && stage !== 'coal'
  const done = stage === 'done'
  const discovered = stage === 'repair' || done
  const paint = useCallback((context: CanvasRenderingContext2D) => paintCave(context, hasOre, hasCoal, done), [hasOre, hasCoal, done])

  function advance(next: CaveStage) {
    onSave({ ...save, stage: next, x: walking.location() })
    setNotice(discoveries[next])
    if (next === 'done') setEnding(true)
  }

  function interact() {
    if (!action || smelting || book || mapOpen || techOpen || ending) return
    walking.halt()
    if (action.next) advance(action.next)
    else if (place === 'exit') onSave({ ...save, active: false, x: walking.location() })
    else if (place === 'forge' && stage === 'smelt') setSmelting(true)
    else if (place === 'forge') setNotice(discovered ? '熔炼台已冷却，图鉴里保留着加工流程。' : '熔炼需要铜矿和一份煤。')
    else if (place === 'gate' && done) { onSave({ ...save, x: walking.location() }); onRuins() }
    else if (place === 'gate') setNotice('轨道拉杆少了一个铜件，闸门暂时打不开。')
    else if (place === 'coal') setNotice(hasCoal ? '剩下的煤嵌在坚硬的岩层里。' : '在这里能找到炉子需要的燃料。')
    else if (place === 'ore') setNotice('青绿的矿痕还留在岩壁上。')
  }

  useEffect(() => {
    if (ending) endingDialog.current?.showModal()
  }, [ending])

  return (
    <main className="valley cave" aria-labelledby="cave-title">
      <AdventureHeader
        summary={summary}
        onBook={() => { walking.halt(); setBook(true) }}
        onMap={() => { walking.halt(); setMapOpen(true) }}
        onTech={() => { walking.halt(); setTechOpen(true) }}
        onLab={() => { onSave({ ...save, x: walking.location() }); onLab() }}
      />
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">第一章</span><h1 id="cave-title">铜矿洞穴</h1></div>
          <div className="valley-location" data-testid="cave-location"><Pickaxe />{place ? cavePlaces[place].name : '洞内小径'}</div>
        </div>
        <div className="valley-scene">
          <TerrainMap {...walking.player} paint={paint} label="铜矿洞穴地图" target={objective.target ? cavePlaces[objective.target] : null} />
          <WalkingControls walker={walking} label={action?.label} onInteract={interact} />
        </div>
        <div className="valley-details">
          <section className="valley-objective" aria-live="polite">
            <span className="valley-kicker">{done ? '已完成' : '当前目标'}</span>
            <h2>{objective.title}</h2><p>{objective.hint}</p>
            {notice && <p className="valley-notice">{notice}</p>}
          </section>
          <section className="valley-pack">
            <span className="valley-kicker">随身材料</span>
            <p>盐 <b>×1</b>{(stage === 'coal' || stage === 'smelt') && <> · 铜矿 <b>×1</b></>}{stage === 'smelt' && <> · 煤 <b>×1</b></>}{stage === 'repair' && <> · 铜件 <b>×1</b></>}</p>
            <div className="valley-keys"><kbd>A</kbd> <kbd>D</kbd> 或方向键移动</div>
          </section>
        </div>
      </div>
      {smelting && <SmelterDialog close={() => setSmelting(false)} collect={() => { setSmelting(false); advance('repair') }} />}
      {book && <DiscoveryBook summary={summary} close={() => setBook(false)} />}
      {mapOpen && <RegionMapDialog current="cave" summary={summary} onTravel={(next) => { setMapOpen(false); onTravel(next) }} onReset={() => { setMapOpen(false); onReset() }} close={() => setMapOpen(false)} />}
      {techOpen && <TechTreeDialog summary={summary} tech={tech} onUnlock={onUnlockTech} onLab={onLab} close={() => setTechOpen(false)} />}
      {ending && (
        <dialog ref={endingDialog} className="valley-dialog" aria-labelledby="tracks-title" onClose={() => setEnding(false)}>
          <header><div><span className="valley-kicker">矿车轨道</span><h2 id="tracks-title">铜矿洞穴已完成</h2></div><Check /></header>
          <p>你用铸好的铜件修好了轨道拉杆。轨道尽头通往一处遗迹。</p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">返回洞穴</button></form>
        </dialog>
      )}
    </main>
  )
}

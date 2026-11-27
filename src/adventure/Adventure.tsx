import { useMemo, useState } from 'react'
import { Cave } from './Cave'
import { readCave, saveCave } from './caveProgress'
import type { CaveSave } from './caveProgress'
import { CatalystGreenhouse, GeothermalFoundry, SaltWetland, TitrationLab } from './ChemFoundryChapters'
import { newChemBranch, newFoundry, readChemBranch, readFoundry, saveChemBranch, saveFoundry } from './chemState'
import type { ChemBranchSave, FoundrySave } from './chemState'
import { Core } from './Core'
import { newCore, readCore, saveCore } from './coreState'
import type { CoreSave } from './coreState'
import { clearAllExplorationProgress, explorationKeys } from './explorationStorage'
import { summarizeExploration } from './journal'
import type { RegionId } from './journal'
import { LogicRelay, Observatory, SchedulerHub } from './MathChapters'
import { newMathBranch, readMathBranch, saveMathBranch } from './mathState'
import type { MathBranchSave } from './mathState'
import { readValley, saveValley } from './progress'
import type { ValleySave } from './progress'
import { Ruins } from './Ruins'
import { newRuins, readRuins, saveRuins } from './ruinsState'
import type { RuinsSave } from './ruinsState'
import { readTech, saveTech, techNodes } from './techTree'
import type { TechId, TechSave } from './techTree'
import { Valley } from './Valley'

const validRegions = new Set<RegionId>([
  'valley', 'cave', 'foundry', 'ruins', 'core',
  'observatory', 'logic', 'scheduler',
  'wetland', 'greenhouse', 'titration',
])

function readSavedRegion(): RegionId | null {
  try {
    const raw = localStorage.getItem(explorationKeys.region)
    return raw && validRegions.has(raw as RegionId) ? (raw as RegionId) : null
  } catch {
    return null
  }
}

function writeSavedRegion(region: RegionId) {
  try { localStorage.setItem(explorationKeys.region, region) } catch { /* Keep in memory. */ }
}

export function Adventure({ onLab }: { onLab: () => void }) {
  const [valley, setValley] = useState(readValley)
  const [save, setSave] = useState(() => {
    const cave = readCave()
    return valley.stage === 'complete' ? cave : { ...cave, active: false }
  })
  const [ruins, setRuins] = useState(readRuins)
  const [core, setCore] = useState(readCore)
  const [math, setMath] = useState(readMathBranch)
  const [chem, setChem] = useState(readChemBranch)
  const [foundry, setFoundry] = useState(readFoundry)
  const [tech, setTech] = useState(readTech)
  const [region, setRegion] = useState<RegionId>(() => {
    const saved = readSavedRegion()
    if (saved) return saved
    if (save.active && save.stage === 'done' && ruins.active && ruins.supplied && core.active) return 'core'
    if (save.active && save.stage === 'done' && ruins.active) return 'ruins'
    if (save.active) return 'cave'
    return 'valley'
  })

  const summary = useMemo(
    () => summarizeExploration(valley, save, ruins, core, math, tech, chem, foundry),
    [valley, save, ruins, core, math, tech, chem, foundry],
  )

  function updateValley(next: ValleySave) {
    setValley(next)
    saveValley(next)
  }

  function update(next: CaveSave) {
    setSave(next)
    saveCave(next)
    if (!next.active && region === 'cave') {
      setRegion('valley')
      writeSavedRegion('valley')
    }
  }

  function updateRuins(next: RuinsSave) {
    setRuins(next)
    saveRuins(next)
  }

  function updateCore(next: CoreSave) {
    setCore(next)
    saveCore(next)
  }

  function updateMath(next: MathBranchSave) {
    setMath(next)
    saveMathBranch(next)
  }

  function updateChem(next: ChemBranchSave) {
    setChem(next)
    saveChemBranch(next)
  }

  function updateFoundry(next: FoundrySave) {
    setFoundry(next)
    saveFoundry(next)
  }

  function unlockTech(id: TechId) {
    const node = techNodes.find((n) => n.id === id)
    if (!node || tech.unlocked.includes(id) || summary.techAvailable < node.cost) return
    const next: TechSave = { unlocked: [...tech.unlocked, id] }
    setTech(next)
    saveTech(next)
  }

  function travel(target: RegionId) {
    const chapter = summary.chapters.find((c) => c.id === target)
    if (!chapter?.unlocked) return
    setRegion(target)
    writeSavedRegion(target)
    if (target === 'valley') {
      update({ ...save, active: false })
      updateRuins({ ...ruins, active: false })
      updateCore({ ...core, active: false })
    } else if (target === 'cave') {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: false })
      updateCore({ ...core, active: false })
    } else if (target === 'ruins') {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: true })
      updateCore({ ...core, active: false })
    } else if (target === 'core') {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: true })
      updateCore({ ...core, active: true })
    }
  }

  function resetAll() {
    clearAllExplorationProgress()
    setValley({ stage: 'survey', x: 77 })
    setSave({ active: false, stage: 'ore', x: 64 })
    setRuins(newRuins)
    setCore(newCore)
    setMath(newMathBranch)
    setChem(newChemBranch)
    setFoundry(newFoundry)
    setTech({ unlocked: [] })
    setRegion('valley')
  }

  if (region === 'observatory') {
    return <Observatory save={math} update={updateMath} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'logic') {
    return <LogicRelay save={math} update={updateMath} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'scheduler') {
    return <SchedulerHub save={math} update={updateMath} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'wetland') {
    return <SaltWetland save={chem} update={updateChem} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'greenhouse') {
    return <CatalystGreenhouse save={chem} update={updateChem} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'titration') {
    return <TitrationLab save={chem} update={updateChem} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'foundry') {
    return <GeothermalFoundry save={foundry} update={updateFoundry} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} onLab={onLab} />
  }
  if (region === 'core' && save.stage === 'done' && ruins.supplied) {
    return <Core save={core} update={updateCore} onBack={() => travel('ruins')} onLab={onLab} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} />
  }
  if (region === 'ruins' && save.stage === 'done') {
    return <Ruins save={ruins} update={updateRuins} onBack={() => travel('cave')} onCore={() => travel('core')} onLab={onLab} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} />
  }
  if (region === 'cave' && valley.stage === 'complete') {
    return <Cave save={save} onSave={update} onLab={onLab} onRuins={() => travel('ruins')} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} />
  }

  return <Valley save={valley} onSave={updateValley} onLab={onLab} onCave={() => travel('cave')} summary={summary} tech={tech} onUnlockTech={unlockTech} onTravel={travel} onReset={resetAll} />
}

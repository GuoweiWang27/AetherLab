import { useMemo, useState } from 'react'
import { Cave } from './Cave'
import { readCave, saveCave } from './caveProgress'
import type { CaveSave } from './caveProgress'
import { Core } from './Core'
import { readCore, saveCore } from './coreState'
import type { CoreSave } from './coreState'
import { summarizeExploration } from './journal'
import type { RegionId } from './journal'
import { readValley, saveValley } from './progress'
import type { ValleySave } from './progress'
import { Ruins } from './Ruins'
import { readRuins, saveRuins } from './ruinsState'
import type { RuinsSave } from './ruinsState'
import { Valley } from './Valley'

export function Adventure({ onLab }: { onLab: () => void }) {
  const [valley, setValley] = useState(readValley)
  const [save, setSave] = useState(() => {
    const cave = readCave()
    return valley.stage === 'complete' ? cave : { ...cave, active: false }
  })
  const [ruins, setRuins] = useState(readRuins)
  const [core, setCore] = useState(readCore)

  const summary = useMemo(() => summarizeExploration(valley, save, ruins, core), [valley, save, ruins, core])

  function updateValley(next: ValleySave) {
    setValley(next)
    saveValley(next)
  }

  function update(next: CaveSave) {
    setSave(next)
    saveCave(next)
  }

  function updateRuins(next: RuinsSave) {
    setRuins(next)
    saveRuins(next)
  }

  function updateCore(next: CoreSave) {
    setCore(next)
    saveCore(next)
  }

  function travel(region: RegionId) {
    const chapter = summary.chapters.find((c) => c.id === region)
    if (!chapter?.unlocked) return
    if (region === 'valley') {
      update({ ...save, active: false })
      updateRuins({ ...ruins, active: false })
      updateCore({ ...core, active: false })
    } else if (region === 'cave') {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: false })
      updateCore({ ...core, active: false })
    } else if (region === 'ruins') {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: true })
      updateCore({ ...core, active: false })
    } else {
      update({ ...save, active: true })
      updateRuins({ ...ruins, active: true })
      updateCore({ ...core, active: true })
    }
  }

  if (save.active && save.stage === 'done' && ruins.active && ruins.supplied && core.active) {
    return (
      <Core
        save={core}
        update={updateCore}
        onBack={() => updateCore({ ...core, active: false })}
        onLab={onLab}
        summary={summary}
        onTravel={travel}
      />
    )
  }

  if (save.active && save.stage === 'done' && ruins.active) {
    return (
      <Ruins
        save={ruins}
        update={updateRuins}
        onBack={() => updateRuins({ ...ruins, active: false })}
        onCore={() => updateCore({ ...core, active: true })}
        onLab={onLab}
        summary={summary}
        onTravel={travel}
      />
    )
  }

  if (save.active) {
    return (
      <Cave
        save={save}
        onSave={update}
        onLab={onLab}
        onRuins={() => updateRuins({ ...ruins, active: true })}
        summary={summary}
        onTravel={travel}
      />
    )
  }

  return (
    <Valley
      save={valley}
      onSave={updateValley}
      onLab={onLab}
      onCave={() => update({ ...save, active: true })}
      summary={summary}
      onTravel={travel}
    />
  )
}

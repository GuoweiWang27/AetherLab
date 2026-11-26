import { useState } from 'react'
import { Cave } from './Cave'
import { readCave, saveCave } from './caveProgress'
import type { CaveSave } from './caveProgress'
import { readValley } from './progress'
import { Valley } from './Valley'
import { Ruins } from './Ruins'
import { readRuins, saveRuins } from './ruinsState'
import type { RuinsSave } from './ruinsState'

export function Adventure({ onLab }: { onLab: () => void }) {
  const [save, setSave] = useState(() => {
    const cave = readCave()
    return readValley().stage === 'complete' ? cave : { ...cave, active: false }
  })
  const [ruins, setRuins] = useState(readRuins)

  function updateRuins(next: RuinsSave) {
    setRuins(next)
    saveRuins(next)
  }

  function update(next: CaveSave) {
    setSave(next)
    saveCave(next)
  }

  if (save.active && save.stage === 'done' && ruins.active) {
    return <Ruins save={ruins} update={updateRuins} onBack={() => updateRuins({ ...ruins, active: false })} onLab={onLab} />
  }
  if (save.active) return <Cave save={save} onSave={update} onLab={onLab}
    onRuins={() => updateRuins({ ...ruins, active: true })} foundCircuit={ruins.opened} />
  return <Valley onLab={onLab} onCave={() => update({ ...save, active: true })} foundCopper={save.stage === 'repair' || save.stage === 'done'} />
}

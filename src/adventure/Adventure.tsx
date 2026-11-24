import { useState } from 'react'
import { Cave } from './Cave'
import { readCave, saveCave } from './caveProgress'
import type { CaveSave } from './caveProgress'
import { readValley } from './progress'
import { Valley } from './Valley'

export function Adventure({ onLab }: { onLab: () => void }) {
  const [save, setSave] = useState(() => {
    const cave = readCave()
    return readValley().stage === 'complete' ? cave : { ...cave, active: false }
  })

  function update(next: CaveSave) {
    setSave(next)
    saveCave(next)
  }

  if (save.active) return <Cave save={save} onSave={update} onLab={onLab} />
  return <Valley onLab={onLab} onCave={() => update({ ...save, active: true })} foundCopper={save.stage === 'repair' || save.stage === 'done'} />
}

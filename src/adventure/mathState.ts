import { explorationKeys } from './explorationStorage'
import { mapWidth } from './progress'

export interface MathBranchSave {
  // M1: Observatory
  observatoryX: number
  linearSolved: boolean
  waveSolved: boolean
  // M2: Logic Relay
  logicX: number
  gatesSolved: boolean
  binarySolved: boolean
  // M3: Scheduler Hub
  schedulerX: number
  graphSolved: boolean
  recurrenceSolved: boolean
  mathNoteRead: boolean
}

export const newMathBranch: MathBranchSave = {
  observatoryX: 72,
  linearSolved: false,
  waveSolved: false,
  logicX: 72,
  gatesSolved: false,
  binarySolved: false,
  schedulerX: 72,
  graphSolved: false,
  recurrenceSolved: false,
  mathNoteRead: false,
}

const key = explorationKeys.math
let session = newMathBranch

function validX(x: unknown, fallback: number): number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 12 && x <= mapWidth - 12 ? x : fallback
}

export function readMathBranch(): MathBranchSave {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<MathBranchSave> | null
    if (!raw || typeof raw !== 'object') return newMathBranch
    const linearSolved = raw.linearSolved === true
    const waveSolved = raw.waveSolved === true
    const gatesSolved = raw.gatesSolved === true
    const binarySolved = raw.binarySolved === true
    const graphSolved = raw.graphSolved === true
    const recurrenceSolved = raw.recurrenceSolved === true
    return {
      observatoryX: validX(raw.observatoryX, newMathBranch.observatoryX),
      linearSolved,
      waveSolved,
      logicX: validX(raw.logicX, newMathBranch.logicX),
      gatesSolved,
      binarySolved,
      schedulerX: validX(raw.schedulerX, newMathBranch.schedulerX),
      graphSolved,
      recurrenceSolved,
      mathNoteRead: raw.mathNoteRead === true,
    }
  } catch {
    return session
  }
}

export function saveMathBranch(value: MathBranchSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep playable in memory. */ }
}

export function isObservatoryComplete(save: MathBranchSave) {
  return save.linearSolved && save.waveSolved
}

export function isLogicRelayComplete(save: MathBranchSave) {
  return save.gatesSolved && save.binarySolved
}

export function isSchedulerComplete(save: MathBranchSave) {
  return save.graphSolved && save.recurrenceSolved
}

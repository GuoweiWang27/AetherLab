import { explorationKeys } from './explorationStorage'
import { mapWidth } from './progress'
import { newRuins, readWiring } from './ruinsState'
import type { Wiring } from './ruinsState'

export interface ChemBranchSave {
  // C1: Salt Wetland
  wetlandX: number
  densitySolved: boolean
  crystalSolved: boolean
  // C2: Catalyst Greenhouse
  greenhouseX: number
  dilutionSolved: boolean
  catalysisSolved: boolean
  // C3: Titration Lab
  titrationX: number
  titrationSolved: boolean
  balanceSolved: boolean
  chemNoteRead: boolean
}

export interface FoundrySave {
  x: number
  annealSolved: boolean
  distributionSolved: boolean
  foundryNoteRead: boolean
  wiring?: Wiring
}

export const newChemBranch: ChemBranchSave = {
  wetlandX: 72,
  densitySolved: false,
  crystalSolved: false,
  greenhouseX: 72,
  dilutionSolved: false,
  catalysisSolved: false,
  titrationX: 72,
  titrationSolved: false,
  balanceSolved: false,
  chemNoteRead: false,
}

export const newFoundry: FoundrySave = {
  x: 72,
  annealSolved: false,
  distributionSolved: false,
  foundryNoteRead: false,
  wiring: newRuins.wiring,
}

let chemSession = newChemBranch
let foundrySession = newFoundry

function validX(x: unknown, fallback: number): number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 12 && x <= mapWidth - 12 ? x : fallback
}

export function readChemBranch(): ChemBranchSave {
  try {
    const raw = JSON.parse(localStorage.getItem(explorationKeys.chem) ?? 'null') as Partial<ChemBranchSave> | null
    if (!raw || typeof raw !== 'object') return newChemBranch
    return {
      wetlandX: validX(raw.wetlandX, newChemBranch.wetlandX),
      densitySolved: raw.densitySolved === true,
      crystalSolved: raw.crystalSolved === true,
      greenhouseX: validX(raw.greenhouseX, newChemBranch.greenhouseX),
      dilutionSolved: raw.dilutionSolved === true,
      catalysisSolved: raw.catalysisSolved === true,
      titrationX: validX(raw.titrationX, newChemBranch.titrationX),
      titrationSolved: raw.titrationSolved === true,
      balanceSolved: raw.balanceSolved === true,
      chemNoteRead: raw.chemNoteRead === true,
    }
  } catch {
    return chemSession
  }
}

export function saveChemBranch(value: ChemBranchSave) {
  chemSession = value
  try { localStorage.setItem(explorationKeys.chem, JSON.stringify(value)) } catch { /* Keep playable in memory. */ }
}

export function readFoundry(): FoundrySave {
  try {
    const raw = JSON.parse(localStorage.getItem(explorationKeys.foundry) ?? 'null') as Partial<FoundrySave> | null
    if (!raw || typeof raw !== 'object') return newFoundry
    return {
      x: validX(raw.x, newFoundry.x),
      annealSolved: raw.annealSolved === true,
      distributionSolved: raw.distributionSolved === true,
      foundryNoteRead: raw.foundryNoteRead === true,
      wiring: readWiring(raw.wiring, 12) ?? newRuins.wiring,
    }
  } catch {
    return foundrySession
  }
}

export function saveFoundry(value: FoundrySave) {
  foundrySession = value
  try { localStorage.setItem(explorationKeys.foundry, JSON.stringify(value)) } catch { /* Keep playable in memory. */ }
}

export const isWetlandComplete = (s: ChemBranchSave) => s.densitySolved && s.crystalSolved
export const isGreenhouseComplete = (s: ChemBranchSave) => s.dilutionSolved && s.catalysisSolved
export const isTitrationComplete = (s: ChemBranchSave) => s.titrationSolved && s.balanceSolved
export const isFoundryComplete = (s: FoundrySave) => s.annealSolved && s.distributionSolved

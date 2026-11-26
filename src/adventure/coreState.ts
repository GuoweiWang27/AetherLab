import { explorationKeys } from './explorationStorage'
import { mapWidth } from './progress'
import { newRuins, partIds, protect, terminal, terminalIds } from './ruinsState'
import type { Wiring } from './ruinsState'

export const corePlaces = {
  exit: { x: 56, y: 92, name: '遗迹通道' },
  crystal: { x: 168, y: 112, name: '催化晶体脉' },
  relay: { x: 296, y: 96, name: '脉冲中继台' },
  core: { x: 428, y: 74, name: '以太核心柱' },
  archive: { x: 520, y: 102, name: '观测日志台' },
} as const

export type CorePlace = keyof typeof corePlaces

export interface CoreSave {
  active: boolean
  x: number
  crystal: boolean
  charged: boolean
  activated: boolean
  logRead: boolean
  cleanCharge: boolean
  pulse?: Wiring
}

const key = explorationKeys.core

export const newCore: CoreSave = {
  active: false,
  x: 68,
  crystal: false,
  charged: false,
  activated: false,
  logRead: false,
  cleanCharge: false,
  pulse: newRuins.wiring,
}

let session = newCore

export function nearbyCorePlace(x: number): CorePlace | undefined {
  return (Object.keys(corePlaces) as CorePlace[]).find((id) => Math.abs(corePlaces[id].x - x) <= 28)
}

function readPulseWiring(wiring: Wiring | undefined): Wiring | undefined {
  if (!wiring?.layout || typeof wiring.layout !== 'object' || Array.isArray(wiring.layout) ||
    typeof wiring.closed !== 'boolean' || !Array.isArray(wiring.wires) ||
    wiring.wires.length > terminalIds.length * (terminalIds.length - 1) / 2 ||
    !(wiring.trip === null || Number.isFinite(wiring.trip) && wiring.trip > 0.8 && wiring.trip <= 6)) return undefined
  const layout: Wiring['layout'] = {}
  for (const id of partIds) {
    const point = wiring.layout[id]
    if (!point) continue
    if (!Number.isFinite(point.x) || point.x < 12 || point.x > 88 || !Number.isFinite(point.y) || point.y < 14 || point.y > 86) return undefined
    layout[id] = point
  }
  const valid = new Set(partIds.filter((id) => layout[id]).flatMap((id) => [terminal(id, 0), terminal(id, 1)]))
  if (wiring.wires.some((wire) => !Array.isArray(wire) || wire.length !== 2 ||
    wire[0] === wire[1] || !valid.has(wire[0]) || !valid.has(wire[1]))) return undefined
  if (new Set(wiring.wires.map(([a, b]) => a < b ? `${a}-${b}` : `${b}-${a}`)).size !== wiring.wires.length) return undefined
  return protect({ ...wiring, layout })
}

export function readCore(): CoreSave {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<CoreSave> | null
    if (!raw || typeof raw.active !== 'boolean' || typeof raw.x !== 'number' ||
      !Number.isFinite(raw.x) || raw.x < 12 || raw.x > mapWidth - 12) return newCore
    const crystal = raw.crystal === true
    const charged = raw.charged === true
    const activated = crystal && charged && raw.activated === true
    const logRead = raw.logRead === true
    const cleanCharge = charged && raw.cleanCharge === true
    return {
      active: raw.active,
      x: raw.x,
      crystal,
      charged,
      activated,
      logRead,
      cleanCharge,
      pulse: readPulseWiring(raw.pulse) ?? newRuins.wiring,
    }
  } catch {
    return session
  }
}

export function saveCore(value: CoreSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep this session playable. */ }
}

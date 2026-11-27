import { explorationKeys } from './explorationStorage'
import { fogCellSize, fogCols, fogRows, homeBuildings, worldHeight, worldWidth } from './openWorldData'
import type { ResourceId } from './openWorldData'
import { newRuins, readWiring } from './ruinsState'
import type { Wiring } from './ruinsState'

export interface OpenWorldSave {
  x: number
  y: number
  explored: string[] // "col,row"
  repaired: string[] // poi ids
  loreRead: string[] // lore poi ids
  harvested: string[] // resource node ids
  inventory: Record<ResourceId, number>
  buildings: string[] // home building ids
  wirings: Record<string, Wiring>
}

const emptyInventory: Record<ResourceId, number> = {
  salt: 0,
  copper: 0,
  coal: 0,
  quartz: 0,
  oil: 0,
  crystal: 0,
}

export function revealFog(existing: readonly string[], x: number, y: number, radius = 250): string[] {
  const set = new Set(existing)
  const minCol = Math.max(0, Math.floor((x - radius) / fogCellSize))
  const maxCol = Math.min(fogCols - 1, Math.floor((x + radius) / fogCellSize))
  const minRow = Math.max(0, Math.floor((y - radius) / fogCellSize))
  const maxRow = Math.min(fogRows - 1, Math.floor((y + radius) / fogCellSize))
  let changed = false
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const cx = (col + 0.5) * fogCellSize
      const cy = (row + 0.5) * fogCellSize
      if (Math.hypot(cx - x, cy - y) <= radius + fogCellSize * 0.45) {
        const key = `${col},${row}`
        if (!set.has(key)) {
          set.add(key)
          changed = true
        }
      }
    }
  }
  return changed ? Array.from(set) : (existing as string[])
}

export const newOpenWorld: OpenWorldSave = {
  x: 1200,
  y: 955,
  explored: revealFog([], 1200, 955, 290),
  repaired: [],
  loreRead: [],
  harvested: [],
  inventory: { ...emptyInventory },
  buildings: [],
  wirings: {},
}

const key = explorationKeys.openWorld
let session = newOpenWorld

export function readOpenWorld(): OpenWorldSave {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<OpenWorldSave> | null
    if (!raw || typeof raw !== 'object') return newOpenWorld
    const x = typeof raw.x === 'number' && Number.isFinite(raw.x) ? Math.max(40, Math.min(worldWidth - 40, raw.x)) : newOpenWorld.x
    const y = typeof raw.y === 'number' && Number.isFinite(raw.y) ? Math.max(40, Math.min(worldHeight - 40, raw.y)) : newOpenWorld.y
    const explored = Array.isArray(raw.explored) ? raw.explored.filter((v): v is string => typeof v === 'string') : []
    const repaired = Array.isArray(raw.repaired) ? Array.from(new Set(raw.repaired.filter((v): v is string => typeof v === 'string'))) : []
    const loreRead = Array.isArray(raw.loreRead) ? Array.from(new Set(raw.loreRead.filter((v): v is string => typeof v === 'string'))) : []
    const harvested = Array.isArray(raw.harvested) ? Array.from(new Set(raw.harvested.filter((v): v is string => typeof v === 'string'))) : []
    const buildings = Array.isArray(raw.buildings) ? Array.from(new Set(raw.buildings.filter((v): v is string => typeof v === 'string'))) : []
    const inv: Record<ResourceId, number> = { ...emptyInventory }
    if (raw.inventory && typeof raw.inventory === 'object') {
      for (const k of Object.keys(emptyInventory) as ResourceId[]) {
        const val = (raw.inventory as Partial<Record<ResourceId, unknown>>)[k]
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0) inv[k] = Math.floor(val)
      }
    }
    const wirings: Record<string, Wiring> = {}
    if (raw.wirings && typeof raw.wirings === 'object') {
      for (const [id, w] of Object.entries(raw.wirings)) {
        const parsed = readWiring(w as Wiring, id === 'p-dist' ? 12 : 6)
        if (parsed) wirings[id] = parsed
      }
    }
    return {
      x,
      y,
      explored: revealFog(explored, x, y, 250),
      repaired,
      loreRead,
      harvested,
      inventory: inv,
      buildings,
      wirings,
    }
  } catch {
    return session
  }
}

export function saveOpenWorld(value: OpenWorldSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep playable in memory. */ }
}

export function openWorldTechStats(save: OpenWorldSave) {
  const earned = save.repaired.length
  const spent = save.buildings.reduce((sum, id) => sum + (homeBuildings.find((b) => b.id === id)?.techCost ?? 0), 0)
  return {
    earned,
    spent,
    available: Math.max(0, earned - spent),
  }
}

export function canBuildHome(save: OpenWorldSave, buildingId: string): boolean {
  if (save.buildings.includes(buildingId)) return false
  const b = homeBuildings.find((item) => item.id === buildingId)
  if (!b) return false
  const { available } = openWorldTechStats(save)
  if (available < b.techCost) return false
  for (const [res, need] of Object.entries(b.materials) as [ResourceId, number][]) {
    if ((save.inventory[res] ?? 0) < need) return false
  }
  return true
}

export function buildHomeFacility(save: OpenWorldSave, buildingId: string): OpenWorldSave {
  if (!canBuildHome(save, buildingId)) return save
  const b = homeBuildings.find((item) => item.id === buildingId)!
  const nextInv = { ...save.inventory }
  for (const [res, need] of Object.entries(b.materials) as [ResourceId, number][]) {
    nextInv[res] = Math.max(0, nextInv[res] - need)
  }
  return {
    ...save,
    inventory: nextInv,
    buildings: [...save.buildings, buildingId],
  }
}

export function getPoiWiring(save: OpenWorldSave, poiId: string): Wiring {
  return save.wirings[poiId] ?? newRuins.wiring
}

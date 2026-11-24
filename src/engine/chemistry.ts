import { MaterialId as M, materials } from './materials'
import type { MaterialId } from './materials'
import type { ReactionId } from './reactionCatalog'
import { stirringFactor } from './stirring'
import { isAqueous, saltCapacity } from './solution'

interface Recipe {
  id: ReactionId
  source: MaterialId
  contact: MaterialId
  products: readonly [MaterialId, MaterialId]
  chance: number
  aboveOnly?: boolean
  minimumTemperature?: number
  warmerChance?: { start: number; perDegree: number; extraMax: number }
  catalyst?: { material: MaterialId; factor: number }
  stirringFactor?: number
  transfersSalt?: boolean
}

export const chemistryRecipes: readonly Recipe[] = [
  {
    id: 'salt-dissolves', source: M.Salt, contact: M.Water, products: [M.Air, M.Saltwater], chance: 0.18,
    warmerChance: { start: 20, perDegree: 0.004, extraMax: 0.24 },
    catalyst: { material: M.Catalyst, factor: 3 },
    stirringFactor,
    transfersSalt: true,
  },
  {
    id: 'brine-crystallizes', source: M.Saltwater, contact: M.Air, products: [M.Salt, M.Steam],
    chance: 0.34, aboveOnly: true, minimumTemperature: 112,
  },
]

const recipesBySource = materials.map(({ code }) => chemistryRecipes.filter(({ source }) => code === source))
export const chemicalSources = Uint8Array.from(recipesBySource, (recipes) => Number(recipes.length > 0))
export const minimumReactionTemperatures = Float32Array.from(recipesBySource, (recipes) =>
  recipes.reduce((minimum, recipe) => Math.min(minimum, recipe.minimumTemperature ?? -Infinity), Infinity))

export function reactionProbability(recipe: Recipe, temperature: number, catalyzed: boolean, stirred = false) {
  const warmer = recipe.warmerChance
  const bonus = warmer ? Math.min(warmer.extraMax, Math.max(0, temperature - warmer.start) * warmer.perDegree) : 0
  const catalystBoost = catalyzed ? recipe.catalyst?.factor ?? 1 : 1
  const stirringBoost = stirred ? recipe.stirringFactor ?? 1 : 1
  return Math.min(1, (recipe.chance + bonus) * catalystBoost * stirringBoost)
}

interface Conditions {
  width: number
  cells: Uint8Array
  temperatures: Float32Array
  updated: Uint32Array
  stamp: number
  tick: number
  stirredUntil: Readonly<Uint32Array>
  salt: Readonly<Uint16Array>
  random: () => number
}

function neighbor(index: number, direction: number, width: number, length: number) {
  switch (direction) {
    case 0: return index >= width ? index - width : -1
    case 1: return index % width > 0 ? index - 1 : -1
    case 2: return index % width + 1 < width ? index + 1 : -1
    default: return index + width < length ? index + width : -1
  }
}

function touches(index: number, material: MaterialId, { width, cells }: Conditions) {
  for (let direction = 0; direction < 4; direction++) {
    if (cells[neighbor(index, direction, width, cells.length)] === material) return true
  }
  return false
}

export function matchChemistry(index: number, conditions: Conditions) {
  const { cells, temperatures, updated, stamp, tick, stirredUntil, salt, width, random } = conditions
  const material = cells[index] as MaterialId
  const recipes = recipesBySource[material]
  if (!recipes?.length || updated[index] === stamp) return undefined

  for (const recipe of recipes) {
    if (recipe.minimumTemperature !== undefined && temperatures[index]! < recipe.minimumTemperature) continue
    const attempts = recipe.aboveOnly ? 1 : 4
    const start = attempts === 1 ? 0 : Math.floor(random() * attempts)
    for (let attempt = 0; attempt < attempts; attempt++) {
      const target = neighbor(index, (start + attempt) & 3, width, cells.length)
      if (target < 0 || updated[target] === stamp) continue
      if (recipe.transfersSalt) {
        if (!isAqueous(cells[target]!) || salt[target]! >= saltCapacity) continue
      } else if (cells[target] !== recipe.contact) continue
      const temperature = recipe.aboveOnly ? temperatures[index]! : (temperatures[index]! + temperatures[target]!) / 2
      const catalyst = recipe.catalyst?.material
      const catalyzed = catalyst !== undefined && (touches(index, catalyst, conditions) || touches(target, catalyst, conditions))
      const stirred = Boolean(recipe.stirringFactor) && (stirredUntil[index]! >= tick || stirredUntil[target]! >= tick)
      if (random() < reactionProbability(recipe, temperature, catalyzed, stirred)) return { recipe, target, temperature, catalyzed, stirred }
    }
  }
  return undefined
}

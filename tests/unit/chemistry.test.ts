import { expect, it } from 'vitest'
import { chemistryRecipes, reactionProbability } from '../../src/engine/chemistry'
import { MaterialId as M } from '../../src/engine/materials'
import { ReactionActivity, reactionHistoryLimit } from '../../src/engine/reactionActivity'
import { reactionCodes } from '../../src/engine/reactionCatalog'
import { saltCapacity } from '../../src/engine/solution'
import { World } from '../../src/engine/world'

function mixture(seed: number, catalyst = false, temperature = 20) {
  const world = new World(5, 1, seed)
  world.set(0, 0, catalyst ? M.Catalyst : M.Wall)
  world.set(1, 0, M.Salt)
  world.set(2, 0, M.Water)
  world.set(3, 0, M.Wall)
  world.setTemperature(1, 0, temperature)
  world.setTemperature(2, 0, temperature)
  return world
}

function units(world: World) {
  const salt = world.saltMass.reduce((total, amount) => total + amount, 0) / saltCapacity
  let water = 0
  for (const material of world.data) {
    if (material === M.Water || material === M.Steam || material === M.Ice || material === M.Saltwater) water++
  }
  return [salt, water]
}

it('conserves salt and water during dissolution and records the true site', () => {
  const world = mixture(123, true)
  const initial = units(world)
  for (let step = 0; step < 40 && !world.activity.total; step++) world.step()
  expect(units(world)).toEqual(initial)
  expect(world.read(1, 0)).toBe(M.Air)
  expect(world.read(2, 0)).toBe(M.Saltwater)
  expect(world.read(0, 0)).toBe(M.Catalyst)
  expect(world.activity.total).toBe(1)
  expect(world.activity.recent()[0]).toMatchObject({ id: 'salt-dissolves', x: 2, y: 0, temperature: 20, catalyzed: true })
  expect(world.activity.markedKinds[2]).toBe(reactionCodes.catalyst)
  for (let step = 0; step < 20; step++) world.step()
  expect(units(world)).toEqual(initial)
})

it('does not react through a separating wall', () => {
  const world = new World(5, 1)
  for (const [index, material] of [M.Wall, M.Salt, M.Wall, M.Water, M.Wall].entries()) world.set(index, 0, material)
  for (let tick = 0; tick < 180; tick++) world.step()
  expect(world.activity.total).toBe(0)
  expect(units(world)).toEqual([1, 1])
})

it('increases observed seeded dissolution frequency with warmth and catalyst', () => {
  const scores = { normal: 0, warm: 0, catalyst: 0 }
  for (let run = 1; run <= 260; run++) {
    const seed = run * 0x9e3779b1
    const normal = mixture(seed)
    const warm = mixture(seed, false, 70)
    const catalyst = mixture(seed, true)
    normal.step()
    warm.step()
    catalyst.step()
    scores.normal += normal.activity.total
    scores.warm += warm.activity.total
    scores.catalyst += catalyst.activity.total
  }
  expect(scores.normal).toBeGreaterThan(20)
  expect(scores.warm).toBeGreaterThan(scores.normal + 20)
  expect(scores.catalyst).toBeGreaterThan(scores.warm + 15)
  const dissolve = chemistryRecipes[0]!
  expect(reactionProbability(dissolve, 20, true)).toBeCloseTo(3 * reactionProbability(dissolve, 20, false))
  expect(reactionProbability(dissolve, 1500, true)).toBe(1)
})

it('requires heat and a free outlet to recover salt and water from brine', () => {
  const world = new World(3, 2, 432)
  world.set(0, 1, M.Wall)
  world.set(2, 1, M.Wall)
  world.set(1, 1, M.Saltwater)
  for (let step = 0; step < 20; step++) world.step()
  expect(world.activity.total).toBe(0)
  world.set(0, 0, M.Wall)
  world.set(1, 0, M.Wall)
  world.setTemperature(1, 1, 165)
  for (let step = 0; step < 5; step++) world.step()
  expect(world.activity.total).toBe(0)
  world.set(1, 0, M.Air)
  world.setTemperature(1, 1, 165)
  for (let step = 0; step < 40 && !world.activity.total; step++) world.step()
  expect(world.read(1, 1)).toBe(M.Salt)
  expect(world.read(1, 0)).toBe(M.Steam)
  expect(units(world)).toEqual([1, 1])
  expect(world.activity.recent()[0]).toMatchObject({ id: 'brine-crystallizes', x: 1, y: 1, catalyzed: false })
})

it('bounds the event history and clears observation markers with the world', () => {
  const world = new World(8, 6)
  const logger = new ReactionActivity(8, 48)
  for (let ordinal = 1; ordinal <= 180; ordinal++) logger.record('salt-dissolves', ordinal, 7, 22)
  expect(logger.total).toBe(180)
  expect(logger.recent()).toHaveLength(reactionHistoryLimit)
  expect(logger.recent()[0]?.tick).toBe(180)
  expect(logger.recent().at(-1)?.tick).toBe(85)
  world.set(3, 1, M.Water)
  world.setTemperature(3, 1, -30)
  world.step()
  expect(world.activity.recent()[0]?.id).toBe('water-freezes')
  world.clear()
  expect(world.activity.total).toBe(0)
  expect(world.activity.recent()).toEqual([])
  expect(world.activity.markedTicks.some(Boolean)).toBe(false)
})

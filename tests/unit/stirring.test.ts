import { expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { reactionCodes } from '../../src/engine/reactionCatalog'
import { stirringDuration } from '../../src/engine/stirring'
import { World } from '../../src/engine/world'

it('rotates local water and salt while preserving their heat and count', () => {
  const world = new World(4, 4)
  world.set(0, 0, M.Water)
  world.setTemperature(0, 0, 64)
  world.set(1, 0, M.Salt)
  world.stirStroke({ x: 0, y: 0 }, { x: 0, y: 0 }, 1)
  expect(world.read(0, 0)).toBe(M.Air)
  expect(world.read(1, 0)).toBe(M.Water)
  expect(world.readTemperature(1, 0)).toBe(64)
  expect(world.read(1, 1)).toBe(M.Salt)
  expect(world.count).toBe(2)
})

it('never rotates through a solid or moves dry grains', () => {
  const blocked = new World(4, 4)
  blocked.set(0, 0, M.Water)
  blocked.set(1, 0, M.Glass)
  blocked.stirStroke({ x: 0, y: 0 }, { x: 0, y: 0 }, 1)
  expect(blocked.read(0, 0)).toBe(M.Water)
  expect(blocked.read(1, 0)).toBe(M.Glass)

  const dry = new World(4, 4)
  dry.set(0, 0, M.Salt)
  dry.stirStroke({ x: 0, y: 0 }, { x: 0, y: 0 }, 1)
  expect(dry.read(0, 0)).toBe(M.Salt)
})

function narrowChannel(seed: number, salt: boolean) {
  const world = new World(5, 1, seed)
  world.set(0, 0, M.Wall)
  world.set(1, 0, salt ? M.Salt : M.Wall)
  world.set(2, 0, M.Water)
  world.set(3, 0, M.Wall)
  return world
}

it('increases dissolution frequency and identifies actual stirred events', () => {
  let plain = 0
  let stirred = 0
  for (let index = 1; index <= 260; index++) {
    const seed = index * 0x9e3779b1
    const still = narrowChannel(seed, true)
    const mixed = narrowChannel(seed, true)
    mixed.stirStroke({ x: 2, y: 0 }, { x: 2, y: 0 }, 1)
    still.step()
    mixed.step()
    plain += still.activity.total
    stirred += mixed.activity.total
    if (mixed.activity.total) {
      expect(mixed.activity.recent()[0]).toMatchObject({ id: 'salt-dissolves', stirred: true })
      expect(mixed.activity.markedKinds[2]).toBe(reactionCodes.stirring)
      expect(mixed.read(2, 0)).toBe(M.Saltwater)
    }
  }
  expect(stirred).toBeGreaterThan(plain + 20)
})

it('lets the local acceleration expire in simulation time', () => {
  const world = narrowChannel(12, false)
  world.stirStroke({ x: 2, y: 0 }, { x: 2, y: 0 }, 1)
  for (let tick = 0; tick <= stirringDuration; tick++) world.step()
  world.set(1, 0, M.Salt)
  for (let tick = 0; tick < 100 && !world.activity.total; tick++) world.step()
  expect(world.activity.recent()[0]).toMatchObject({ id: 'salt-dissolves', stirred: false })
})

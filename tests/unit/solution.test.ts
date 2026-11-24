import { expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { saltCapacity } from '../../src/engine/solution'
import { World } from '../../src/engine/world'

function row() {
  const world = new World(8, 1)
  world.set(0, 0, M.Saltwater)
  for (let x = 1; x < world.width; x++) world.set(x, 0, M.Water)
  return world
}

it('diffuses salt toward nearly even concentration without changing water or salt totals', () => {
  const world = row()
  expect(world.readSalinity(7, 0)).toBe(0)
  for (let tick = 0; tick < 900; tick++) world.step()
  const salt = [...world.saltMass]
  expect(world.count).toBe(8)
  expect(salt.reduce((sum, value) => sum + value, 0)).toBe(saltCapacity)
  expect(Math.max(...salt) - Math.min(...salt)).toBeLessThan(10)
  expect(world.readSalinity(7, 0)).toBeGreaterThan(0.1)
})

it('does not transfer dissolved salt through a solid partition', () => {
  const world = row()
  world.set(3, 0, M.Glass)
  for (let tick = 0; tick < 800; tick++) world.step()
  expect(world.readSalinity(2, 0)).toBeGreaterThan(0)
  expect(world.readSalinity(4, 0)).toBe(0)
  expect(world.readSalinity(7, 0)).toBe(0)
})

it('stirring speeds diffusion even in a channel too narrow to rotate', () => {
  const still = row()
  const stirred = row()
  stirred.stirStroke({ x: 1, y: 0 }, { x: 1, y: 0 }, 1)
  for (const world of [still, stirred]) {
    world.step()
    world.step()
  }
  expect(stirred.readSalinity(0, 0)).toBeLessThan(still.readSalinity(0, 0)!)
  expect(stirred.saltMass.reduce((sum, value) => sum + value, 0)).toBe(saltCapacity)
})

it('evaporating diluted brine deposits its actual salt instead of a full grain', () => {
  const world = new World(2, 2, 19)
  world.set(0, 1, M.Saltwater)
  world.set(1, 1, M.Water)
  world.step()
  world.step()
  const before = world.saltMass[2]!
  expect(before).toBeLessThan(saltCapacity)
  for (let tick = 0; tick < 40 && world.read(0, 1) !== M.Salt; tick++) {
    world.setTemperature(0, 1, 170)
    world.step()
  }
  expect(world.read(0, 1)).toBe(M.Salt)
  expect(world.saltMass[2]).toBeLessThan(saltCapacity)
  expect(world.saltMass.reduce((sum, value) => sum + value, 0)).toBe(saltCapacity)
})

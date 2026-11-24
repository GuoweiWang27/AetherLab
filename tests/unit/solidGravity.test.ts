import { expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { World } from '../../src/engine/world'

it.each([M.Wall, M.Stone, M.Wood, M.Glass, M.Iron, M.Copper])('lets unsupported solid %d fall and land', (material) => {
  const world = new World(7, 7)
  world.set(3, 1, material)
  for (let tick = 0; tick < 8; tick++) world.step()
  expect(world.read(3, 1)).toBe(M.Air)
  expect(world.read(3, 6)).toBe(material)
  expect(world.count).toBe(1)
})

it('translates a connected mixed-material container, keeping its shape and content totals', () => {
  const world = new World(9, 9)
  world.set(2, 2, M.Glass)
  world.set(2, 3, M.Glass)
  world.set(3, 3, M.Iron)
  world.set(4, 3, M.Copper)
  world.set(4, 2, M.Glass)
  world.set(3, 2, M.Water)
  world.step()
  expect(world.read(2, 3)).toBe(M.Glass)
  expect(world.read(3, 4)).toBe(M.Iron)
  expect(world.read(4, 4)).toBe(M.Copper)
  expect(world.read(4, 3)).toBe(M.Glass)
  expect(world.count).toBe(6)
})

it('holds grounded structures and drops the disconnected part after cutting its support', () => {
  const world = new World(9, 9)
  for (let y = 4; y < 9; y++) world.set(2, y, M.Wall)
  for (let x = 3; x <= 6; x++) world.set(x, 4, M.Stone)
  world.step()
  expect(world.read(6, 4)).toBe(M.Stone)
  world.set(3, 4, M.Air)
  world.step()
  expect(world.read(6, 4)).toBe(M.Air)
  expect(world.read(6, 5)).toBe(M.Stone)
  expect(world.read(2, 4)).toBe(M.Wall)
})

it('lets a dense solid displace water and lets water support lighter wood', () => {
  const world = new World(7, 2)
  world.set(1, 0, M.Iron)
  world.set(5, 0, M.Wood)
  for (let x = 0; x < 7; x++) world.set(x, 1, M.Water)
  world.step()
  expect(world.read(1, 1)).toBe(M.Iron)
  expect(world.read(1, 0)).toBe(M.Water)
  expect(world.read(5, 0)).toBe(M.Wood)
  expect(world.count).toBe(9)
})

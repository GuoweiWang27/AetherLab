import { expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { World } from '../../src/engine/world'
import { ambientTemperature, maximumTemperature, minimumTemperature } from '../../src/engine/thermal'

it('conducts heat into neighboring cells, with copper conducting faster than glass', () => {
  const world = new World(8, 2)
  for (const x of [1, 2]) world.set(x, 1, M.Copper)
  for (const x of [5, 6]) world.set(x, 1, M.Glass)
  world.setTemperature(1, 1, 230)
  world.setTemperature(5, 1, 230)
  world.step()
  world.step()
  expect(world.readTemperature(2, 1)).toBeGreaterThan(world.readTemperature(6, 1)!)
  expect(world.readTemperature(6, 1)).toBeGreaterThan(ambientTemperature)
  expect(world.readTemperature(1, 1)).toBeLessThan(230)
})

it('freezes, melts, vaporizes and condenses water without changing its total', () => {
  const world = new World(3, 1)
  world.set(0, 0, M.Wall)
  world.set(2, 0, M.Wall)
  world.set(1, 0, M.Water)
  for (const [temperature, state] of [
    [-22, M.Ice],
    [42, M.Water],
    [132, M.Steam],
    [51, M.Water],
  ] as const) {
    world.setTemperature(1, 0, temperature)
    world.step()
    expect(world.read(1, 0)).toBe(state)
    expect(world.count).toBe(3)
  }
})

it('cools lava until it solidifies into stone', () => {
  const world = new World(1, 1)
  world.set(0, 0, M.Lava)
  const initial = world.readTemperature(0, 0)!
  for (let step = 0; step < 740; step++) world.step()
  expect(world.readTemperature(0, 0)).toBeLessThan(initial)
  expect(world.read(0, 0)).toBe(M.Stone)
  expect(world.count).toBe(1)
})

it('preserves temperature when a suspended solid moves', () => {
  const world = new World(4, 5)
  world.set(2, 1, M.Ice)
  world.setTemperature(2, 1, -38)
  world.step()
  expect(world.read(2, 2)).toBe(M.Ice)
  expect(world.readTemperature(2, 2)).toBe(-38)
  expect(world.readTemperature(2, 1)).toBe(ambientTemperature)
})

it('clamps brush edits, ignores invalid temperatures and resets an empty thermal world', () => {
  const world = new World(20, 16)
  world.heatStroke({ x: 2, y: 7 }, { x: 18, y: 7 }, 1, Number.MAX_VALUE)
  world.heatStroke({ x: 2, y: 9 }, { x: 18, y: 9 }, 1, -Number.MAX_VALUE)
  expect(world.readTemperature(10, 7)).toBe(maximumTemperature)
  expect(world.readTemperature(10, 9)).toBe(minimumTemperature)
  world.setTemperature(1, 1, Infinity)
  world.setTemperature(1, 1, NaN)
  expect(world.readTemperature(1, 1)).toBe(ambientTemperature)
  for (let step = 0; step < 200; step++) world.step()
  expect(world.temperatures.every((value) => Number.isFinite(value) && value >= minimumTemperature && value <= maximumTemperature)).toBe(true)
  expect(world.hasTemperatureChanges).toBe(true)
  world.clear()
  expect(world.temperatures.every((value) => value === ambientTemperature)).toBe(true)
  expect(world.hasTemperatureChanges).toBe(false)
})

it('uses fire as a local heat source', () => {
  const world = new World(5, 5)
  world.set(2, 2, M.Fire)
  for (let step = 0; step < 8; step++) world.step()
  expect(world.temperatures.some((value, index) => world.data[index] === M.Air && value > ambientTemperature)).toBe(true)
})

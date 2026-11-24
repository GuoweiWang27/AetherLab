import { describe, expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { World } from '../../src/engine/world'

function count(world: World, material: number) {
  return world.data.reduce((sum, value) => sum + Number(value === material), 0)
}

describe('grid physics', () => {
  it('advances a falling grain by one row per tick and never changes its count', () => {
    const world = new World(9, 9)
    world.set(4, 0, M.Sand)
    for (let tick = 1; tick <= 12; tick++) {
      world.step()
      expect(world.tick).toBe(tick)
      expect(world.read(4, Math.min(8, tick))).toBe(M.Sand)
      expect(world.count).toBe(1)
      expect(count(world, M.Sand)).toBe(1)
    }
  })

  it('forms a pile on a solid floor', () => {
    const world = new World(35, 24)
    for (let x = 0; x < world.width; x++) world.set(x, 23, M.Stone)
    for (let y = 0; y < 13; y++) {
      for (let x = 14; x < 21; x++) world.set(x, y, M.Sand)
    }
    for (let step = 0; step < 170; step++) world.step()
    const row = (y: number) => world.data.subarray(y * world.width, (y + 1) * world.width)
    const base = row(22).filter((value) => value === M.Sand)
    const upper = row(18).filter((value) => value === M.Sand)
    expect(base.length).toBeGreaterThan(7)
    expect(upper.length).toBeGreaterThan(0)
    expect(upper.length).toBeLessThan(base.length)
    expect(count(world, M.Stone)).toBe(35)
    expect(count(world, M.Sand)).toBe(91)
  })

  it('fills the floor of a container without leakage through its sides', () => {
    const world = new World(24, 17)
    for (let x = 2; x <= 21; x++) world.set(x, 16, M.Wall)
    for (let y = 1; y <= 16; y++) {
      world.set(2, y, M.Wall)
      world.set(21, y, M.Wall)
    }
    for (let y = 2; y < 8; y++) {
      for (let x = 8; x < 14; x++) world.set(x, y, M.Water)
    }
    for (let step = 0; step < 450; step++) world.step()
    for (let x = 3; x <= 20; x++) expect(world.read(x, 15)).toBe(M.Water)
    expect(count(world, M.Water)).toBe(36)
    expect(count(world, M.Wall)).toBe(50)
    expect(world.read(1, 16)).toBe(M.Air)
    expect(world.read(22, 16)).toBe(M.Air)
  })

  it('swaps denser sand with confined water without losing or duplicating either cell', () => {
    const world = new World(5, 4)
    for (let x = 0; x < world.width; x++) world.set(x, 3, M.Wall)
    world.set(1, 2, M.Wall)
    world.set(3, 2, M.Wall)
    world.set(2, 1, M.Sand)
    world.set(2, 2, M.Water)
    world.step()
    expect(world.read(2, 1)).toBe(M.Water)
    expect(world.read(2, 2)).toBe(M.Sand)
    expect(count(world, M.Sand)).toBe(1)
    expect(count(world, M.Water)).toBe(1)
  })

  it('does not cross a sealed diagonal corner', () => {
    const world = new World(5, 3)
    world.set(0, 2, M.Wall)
    world.set(0, 1, M.Wall)
    world.set(1, 1, M.Wall)
    world.set(3, 1, M.Stone)
    world.set(4, 1, M.Stone)
    world.set(4, 2, M.Stone)
    world.set(2, 2, M.Wall)
    world.set(2, 1, M.Water)
    for (let step = 0; step < 20; step++) world.step()
    expect(world.read(2, 1)).toBe(M.Water)
  })

  it('replays the same seed and preserves all material totals in a mixed world', () => {
    function scene() {
      const world = new World(50, 30, 0x7b61a)
      world.stroke({ x: 5, y: 25 }, { x: 44, y: 25 }, 1, M.Wall)
      world.stroke({ x: 8, y: 6 }, { x: 34, y: 6 }, 3, M.Sand)
      world.stroke({ x: 9, y: 17 }, { x: 36, y: 17 }, 2, M.Water)
      return world
    }
    const a = scene()
    const b = scene()
    const totals = [M.Wall, M.Sand, M.Water].map((material) => count(a, material))
    for (let step = 0; step < 150; step++) {
      a.step()
      b.step()
    }
    expect(a.data).toEqual(b.data)
    expect([M.Wall, M.Sand, M.Water].map((material) => count(a, material))).toEqual(totals)
    expect(a.count).toBe(totals.reduce((sum, value) => sum + value, 0))
  })

  it('samples both diagonal directions without a persistent left or right preference', () => {
    let left = 0
    for (let seed = 1; seed <= 160; seed++) {
      const world = new World(5, 3, seed * 0x9e3779b1)
      world.set(2, 1, M.Sand)
      world.set(2, 2, M.Wall)
      world.step()
      if (world.read(1, 2) === M.Sand) left++
    }
    expect(left).toBeGreaterThan(55)
    expect(left).toBeLessThan(105)
  })
})

describe('grid editing', () => {
  it('paints a continuous clipped stroke, preserves solids and erases any material', () => {
    const world = new World(16, 10)
    world.set(8, 4, M.Wall)
    world.stroke({ x: -3, y: 4 }, { x: 18, y: 4 }, 1, M.Sand)
    for (let x = 0; x < world.width; x++) {
      expect(world.read(x, 4)).toBe(x === 8 ? M.Wall : M.Sand)
    }
    expect(world.count).toBe(48)
    expect(world.read(-1, 4)).toBeNull()
    world.stroke({ x: 8, y: 4 }, { x: 8, y: 4 }, 1, M.Air)
    expect(world.read(8, 4)).toBe(M.Air)
    expect(world.count).toBe(43)
    world.step()
    world.clear()
    expect(world.tick).toBe(0)
    expect(world.count).toBe(0)
    expect(world.data.every((material) => material === M.Air)).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { MaterialId as M, materials } from '../../src/engine/materials'
import { reactions } from '../../src/engine/reactions'
import { World } from '../../src/engine/world'

function count(world: World, material: number) {
  return world.data.reduce((sum, value) => sum + Number(value === material), 0)
}

describe('material and reaction registries', () => {
  it('registers a unique entry for every numeric id and reaction target', () => {
    expect(materials.map(({ code }) => code)).toEqual(Object.values(M))
    expect(new Set(materials.map(({ id }) => id)).size).toBe(materials.length)
    expect(new Set(reactions.map(({ neighbor }) => neighbor)).size).toBe(reactions.length)
  })
})

describe('combustion', () => {
  it('spreads to adjacent wood and leaves ash and smoke', () => {
    const world = new World(34, 35)
    for (let x = 6; x <= 22; x++) world.set(x, 34, M.Wood)
    for (let x = 7; x < 12; x++) world.set(x, 33, M.Fire)
    let distantBurn = false
    let sawSmoke = false
    for (let tick = 0; tick < 240; tick++) {
      world.step()
      distantBurn ||= world.isBurning(19, 34)
      sawSmoke ||= count(world, M.Smoke) > 0
    }
    expect(distantBurn).toBe(true)
    expect(sawSmoke).toBe(true)
    expect(count(world, M.Wood)).toBe(0)
    expect(count(world, M.Ash)).toBe(17)
    expect(world.count).toBe(world.data.filter(Boolean).length)
  })

  it('converts burning oil to smoke while preserving its countdown when it flows', () => {
    const world = new World(17, 25)
    for (let x = 5; x <= 10; x++) world.set(x, 10, M.Oil)
    for (let x = 5; x <= 10; x++) world.set(x, 9, M.Fire)
    let burningOilMoved = false
    for (let tick = 0; tick < 50; tick++) {
      world.step()
      for (let y = 12; y < world.height; y++) {
        burningOilMoved ||= world.read(8, y) === M.Oil && world.isBurning(8, y)
      }
    }
    expect(burningOilMoved).toBe(true)
    for (let tick = 0; tick < 150; tick++) world.step()
    expect(count(world, M.Oil)).toBeLessThan(6)
    expect(count(world, M.Smoke)).toBeGreaterThan(0)
  })

  it('gives water contact priority over igniting an adjacent fuel', () => {
    const world = new World(7, 7)
    world.set(3, 3, M.Fire)
    world.set(2, 3, M.Wood)
    world.set(4, 3, M.Water)
    world.step()
    expect(world.read(3, 3)).toBe(M.Smoke)
    expect(world.isBurning(2, 3)).toBe(false)
    expect(count(world, M.Water)).toBe(1)
    expect(world.hasFlames).toBe(false)
  })

  it('lets nearby oxygen increase ignition frequency and sometimes be consumed', () => {
    let inAir = 0
    let inOxygen = 0
    let consumed = 0
    for (let seed = 1; seed <= 180; seed++) {
      for (const oxygen of [false, true]) {
        const world = new World(7, 7, seed * 0x9e3779b1)
        world.set(3, 3, M.Fire)
        world.set(2, 3, M.Wood)
        for (let y = 4; y < 7; y++) world.set(2, y, M.Wall)
        if (oxygen) world.set(3, 4, M.Oxygen)
        world.step()
        if (!oxygen && world.isBurning(2, 3)) inAir++
        if (oxygen && world.isBurning(2, 3)) inOxygen++
        if (oxygen && count(world, M.Oxygen) === 0) consumed++
      }
    }
    expect(inOxygen).toBeGreaterThan(inAir + 30)
    expect(consumed).toBeGreaterThan(0)
  })
})

describe('new material movement', () => {
  it('moves smoke upward, keeps its lifetime on movement, then dissipates it', () => {
    const world = new World(24, 33)
    world.set(12, 24, M.Smoke)
    const original = world.lifetimes[24 * world.width + 12] ?? 0
    for (let step = 0; step < 35; step++) world.step()
    const index = world.data.indexOf(M.Smoke)
    expect(index).toBeGreaterThanOrEqual(0)
    expect(Math.floor(index / world.width)).toBeLessThan(24)
    expect(world.lifetimes[index]).toBe(original - 35)
    for (let step = 35; step < original; step++) world.step()
    expect(world.count).toBe(0)
  })

  it('diffuses oxygen through empty space without creating or destroying it', () => {
    const world = new World(16, 16)
    world.set(8, 8, M.Oxygen)
    let moved = false
    for (let step = 0; step < 15; step++) {
      world.step()
      moved ||= world.read(8, 8) !== M.Oxygen
      expect(world.count).toBe(1)
    }
    expect(moved).toBe(true)
    expect(count(world, M.Oxygen)).toBe(1)
  })

  it('lets water sink through oil while glass prevents it from draining', () => {
    const world = new World(5, 4)
    for (let x = 0; x < world.width; x++) world.set(x, 3, M.Glass)
    world.set(1, 2, M.Iron)
    world.set(3, 2, M.Copper)
    world.set(2, 2, M.Oil)
    world.set(2, 1, M.Water)
    world.step()
    expect(world.read(2, 2)).toBe(M.Water)
    expect(world.read(2, 1)).toBe(M.Oil)
    expect(world.read(1, 2)).toBe(M.Iron)
    expect(world.read(3, 2)).toBe(M.Copper)
    expect(count(world, M.Glass)).toBe(5)
    expect(world.count).toBe(9)
  })
})

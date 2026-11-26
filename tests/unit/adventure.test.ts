import { describe, expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { fieldAction, nearbyPlace, places } from '../../src/adventure/progress'
import { buildSeparator, outputGoal, separatorOutput, stepSeparator } from '../../src/adventure/separation'
import { caveAction, nearbyCavePlace } from '../../src/adventure/caveProgress'
import { buildSmelter, castingGoal, oreCount, smelterOutput, stepSmelter } from '../../src/adventure/smelting'

describe('river valley', () => {
  it('requires proximity and keeps the cave locked until water is delivered', () => {
    expect(nearbyPlace(places.station.x + 26)).toBe('station')
    expect(nearbyPlace(places.station.x + 27)).toBeUndefined()
    expect(fieldAction('process', undefined)).toBeUndefined()
    expect(fieldAction('survey', 'pool')?.next).toBeUndefined()
    expect(fieldAction('collect', 'pool')?.next).toBe('process')
    expect(fieldAction('deliver', 'cave')?.next).toBeUndefined()
    expect(fieldAction('deliver', 'station')?.next).toBe('cave')
    expect(fieldAction('cave', 'cave')?.next).toBe('complete')
  })

  it('produces real salt and water through the two simulated transformations', () => {
    const world = buildSeparator()
    const initialSalt = world.saltMass.reduce((sum, mass) => sum + mass, 0)
    expect(separatorOutput(world)).toEqual({ fresh: 0, salt: 0, ready: false })
    for (let i = 0; i < 80 && !separatorOutput(world).ready; i++) stepSeparator(world, true, true)
    expect(separatorOutput(world).ready).toBe(true)
    expect(separatorOutput(world).fresh).toBeGreaterThanOrEqual(outputGoal)
    expect(world.activity.recent().map(({ id }) => id)).toEqual(expect.arrayContaining(['brine-crystallizes', 'steam-condenses']))
    expect(world.saltMass.reduce((sum, mass) => sum + mass, 0)).toBe(initialSalt)
    expect(world.data.some((cell) => cell === M.Water)).toBe(true)
  })

  it('cannot deliver distilled water without both devices', () => {
    for (const [heater, condenser] of [[true, false], [false, true]] as const) {
      const world = buildSeparator()
      for (let i = 0; i < 50; i++) stepSeparator(world, heater, condenser)
      expect(separatorOutput(world).ready).toBe(false)
      expect(separatorOutput(world).fresh).toBe(0)
    }
  })
})

describe('copper cave', () => {
  it('checks mining prerequisites and consumes the copper part before opening the track', () => {
    expect(nearbyCavePlace(170)).toBe('ore')
    expect(caveAction('ore', 'coal')?.next).toBeUndefined()
    expect(caveAction('ore', 'ore')?.next).toBe('coal')
    expect(caveAction('coal', 'coal')?.next).toBe('smelt')
    expect(caveAction('smelt', 'gate')?.next).toBeUndefined()
    expect(caveAction('repair', 'gate')?.next).toBe('done')
  })

  it('admits only actually formed and cooled copper from the simulation', () => {
    const world = buildSmelter()
    expect(smelterOutput(world)).toEqual({ maximum: 20, formed: 0, cooled: 0, ready: false })
    for (let tick = 0; tick < 10; tick++) stepSmelter(world, true, false)
    expect(smelterOutput(world).maximum).toBeGreaterThan(500)
    expect(smelterOutput(world).formed).toBe(0)
    for (let tick = 0; tick < 40 && smelterOutput(world).formed === 0; tick++) stepSmelter(world, true, true)
    expect(smelterOutput(world).formed).toBeGreaterThan(0)
    expect(smelterOutput(world).ready).toBe(false)
    for (let tick = 0; tick < 70 && !smelterOutput(world).ready; tick++) stepSmelter(world, true, true)
    const output = smelterOutput(world)
    expect(output.ready).toBe(true)
    expect(output.cooled).toBeGreaterThanOrEqual(castingGoal)
    expect(output.formed).toBeLessThanOrEqual(oreCount)
    expect(world.data.filter((cell) => cell === M.Copper)).toHaveLength(oreCount)
  })
})

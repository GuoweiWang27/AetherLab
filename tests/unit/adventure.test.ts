import { describe, expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { fieldAction, nearbyPlace, places } from '../../src/adventure/progress'
import { buildSeparator, outputGoal, separatorOutput, stepSeparator } from '../../src/adventure/separation'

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

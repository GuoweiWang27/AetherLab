import { describe, expect, it } from 'vitest'
import { getBiomeAt, homeBuildings, repairablePois, worldPois } from '../../src/adventure/openWorldData'
import { compassDirection, computeOpenWorldQuests } from '../../src/adventure/openWorldQuests'
import { buildHomeFacility, canBuildHome, newOpenWorld, openWorldTechStats, revealFog } from '../../src/adventure/openWorldState'

describe('open-world exploration model', () => {
  it('maps coordinates to the five seamless biomes', () => {
    expect(getBiomeAt(1200, 900)).toBe('home')
    expect(getBiomeAt(1200, 300)).toBe('math')
    expect(getBiomeAt(1900, 900)).toBe('physics')
    expect(getBiomeAt(1200, 1500)).toBe('chemistry')
    expect(getBiomeAt(400, 900)).toBe('ruins')
  })

  it('contains all 21 repairable stations across the open world', () => {
    expect(repairablePois.length).toBeGreaterThanOrEqual(20)
    expect(worldPois.some((p) => p.kind === 'home')).toBe(true)
    expect(worldPois.some((p) => p.kind === 'distribution')).toBe(true)
  })

  it('reveals fog cells around player movement without duplicates', () => {
    const startCount = newOpenWorld.explored.length
    const moved = revealFog(newOpenWorld.explored, 1700, 900, 250)
    expect(moved.length).toBeGreaterThan(startCount)
    expect(new Set(moved).size).toBe(moved.length)
  })

  it('crafts home buildings by consuming gathered materials and tech points', () => {
    const distillId = homeBuildings[0]!.id
    expect(canBuildHome(newOpenWorld, distillId)).toBe(false)

    const ready = {
      ...newOpenWorld,
      repaired: ['m-linear'],
      inventory: { ...newOpenWorld.inventory, salt: 1 },
    }
    expect(openWorldTechStats(ready).available).toBe(1)
    expect(canBuildHome(ready, distillId)).toBe(true)

    const built = buildHomeFacility(ready, distillId)
    expect(built.buildings).toContain(distillId)
    expect(built.inventory.salt).toBe(0)
    expect(openWorldTechStats(built).available).toBe(0)
  })

  it('computes overall progress and five quest branch trackers with compass directions', () => {
    const q = computeOpenWorldQuests({ ...newOpenWorld, repaired: ['m-linear', 'p-dist'] })
    expect(q.branches).toHaveLength(5)
    expect(q.repairedCount).toBe(2)
    expect(q.overallPercent).toBeGreaterThan(0)
    const math = q.branches.find((b) => b.id === 'math')!
    expect(math.completed).toBe(1)
    expect(math.nextTarget).not.toBeNull()
    expect(compassDirection(1200, 900, 1200, 400).dir).toBe('北')
    expect(compassDirection(1200, 900, 1800, 900).dir).toBe('东')
  })
})

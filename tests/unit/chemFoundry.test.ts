import { describe, expect, it } from 'vitest'
import {
  evaluateAnnealing,
  evaluateBalancing,
  evaluateCatalysis,
  evaluateCrystallization,
  evaluateDensitySeparation,
  evaluateDilution,
  evaluateDistribution,
  evaluateTitration,
} from '../../src/adventure/chemPuzzles'
import { measureDistribution, protectDistribution } from '../../src/adventure/ruinsState'

describe('chemistry branch puzzle models', () => {
  it('verifies three-phase density separation requires settling and correct layers', () => {
    expect(evaluateDensitySeparation({ oil: 'top', brine: 'middle', sand: 'bottom' }, false).solved).toBe(false)
    expect(evaluateDensitySeparation({ oil: 'bottom', brine: 'middle', sand: 'top' }, true).solved).toBe(false)
    expect(evaluateDensitySeparation({ oil: 'top', brine: 'middle', sand: 'bottom' }, true).solved).toBe(true)
  })

  it('verifies solubility recrystallization without dry boiling', () => {
    expect(evaluateCrystallization(100, 10).dryBoil).toBe(true)
    expect(evaluateCrystallization(40, 10).fullDissolve).toBe(false)
    const ok = evaluateCrystallization(80, 10)
    expect(ok.solved).toBe(true)
    expect(ok.yieldPercent).toBeGreaterThanOrEqual(60)
  })

  it('verifies C1V1 = C2V2 dilution to 100 mL at 6%', () => {
    expect(evaluateDilution(50, 50).solved).toBe(false)
    const ok = evaluateDilution(25, 75)
    expect(ok.solved).toBe(true)
    expect(ok.concentration).toBeCloseTo(6, 3)
  })

  it('verifies catalytic reaction needs catalyst and avoids >70C thermal deactivation', () => {
    expect(evaluateCatalysis(false, 55, 'high').solved).toBe(false)
    expect(evaluateCatalysis(true, 85, 'high').deactivated).toBe(true)
    expect(evaluateCatalysis(true, 60, 'high').solved).toBe(true)
  })

  it('verifies acid-base titration equivalence at 24.0 mL', () => {
    expect(evaluateTitration(10).solved).toBe(false)
    expect(evaluateTitration(30).solved).toBe(false)
    const ok = evaluateTitration(24)
    expect(ok.solved).toBe(true)
    expect(ok.ph).toBeCloseTo(7.0, 1)
  })

  it('verifies stoichiometry balancing for both reactions', () => {
    expect(evaluateBalancing([1, 1, 1, 1], [1, 1, 1]).solved).toBe(false)
    expect(evaluateBalancing([1, 2, 1, 2], [2, 2, 1]).solved).toBe(true)
  })
})

describe('geothermal foundry physics models', () => {
  it('verifies glass melting and annealing stress limits', () => {
    expect(evaluateAnnealing(1200, 550, 10).melted).toBe(false)
    expect(evaluateAnnealing(1500, 550, 35).cracked).toBe(true)
    expect(evaluateAnnealing(1500, 550, 10).solved).toBe(true)
  })

  it('verifies series/parallel distribution under 2.5A fuse', () => {
    expect(evaluateDistribution('parallel', 0).blown).toBe(true)
    expect(evaluateDistribution('parallel', 2).solved).toBe(true)
    expect(evaluateDistribution('series', 0).solved).toBe(true)
  })

  it('solves real drag-and-wire distribution circuits with 2.5A fuse protection', () => {
    const rawParallel = protectDistribution({
      layout: { busSource: { x: 20, y: 30 }, switch: { x: 40, y: 30 }, furnaceCtrl: { x: 70, y: 30 }, coolingFan: { x: 70, y: 70 } },
      wires: [
        ['busSource:0', 'switch:0'],
        ['switch:1', 'furnaceCtrl:0'], ['switch:1', 'coolingFan:0'],
        ['furnaceCtrl:1', 'busSource:1'], ['coolingFan:1', 'busSource:1'],
      ],
      closed: true,
      trip: null,
    })
    expect(rawParallel.trip).toBeCloseTo(3.0, 2)

    const limitedParallel = protectDistribution({
      layout: { busSource: { x: 20, y: 30 }, switch: { x: 35, y: 30 }, resistor: { x: 52, y: 30 }, furnaceCtrl: { x: 75, y: 30 }, coolingFan: { x: 75, y: 70 } },
      wires: [
        ['busSource:0', 'switch:0'], ['switch:1', 'resistor:0'],
        ['resistor:1', 'furnaceCtrl:0'], ['resistor:1', 'coolingFan:0'],
        ['furnaceCtrl:1', 'busSource:1'], ['coolingFan:1', 'busSource:1'],
      ],
      closed: true,
      trip: null,
    })
    expect(limitedParallel.trip).toBeNull()
    const reading = measureDistribution(limitedParallel)
    expect(reading.current).toBeCloseTo(2.0, 2)
    expect(reading.furnacePower).toBeCloseTo(6.0, 2)
    expect(reading.fanPower).toBeCloseTo(6.0, 2)
  })
})

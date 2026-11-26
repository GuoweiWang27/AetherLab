import { describe, expect, it } from 'vitest'
import { atThreshold, capacity, completeRoute, initialWater, stepWater, targetWater } from '../../src/adventure/waterSupply'
import type { Pipe } from '../../src/adventure/waterSupply'
import { measure } from '../../src/adventure/ruinsState'
import type { Wiring } from '../../src/adventure/ruinsState'

const pipes: Pipe[] = [['source-out', 'pump-in'], ['pump-out', 'valve-in'], ['valve-out', 'target-in']]

describe('water supply', () => {
  it('requires a continuous directed route through both devices, an open valve and power', () => {
    expect(completeRoute(pipes)).toBe(true)
    expect(completeRoute(pipes.slice(1))).toBe(false)
    expect(completeRoute([['source-out', 'pump-in'], ['pump-out', 'target-in']])).toBe(false)
    expect(completeRoute([['source-out', 'valve-in'], ['valve-out', 'pump-in'], ['pump-out', 'target-in']])).toBe(true)
    expect(stepWater(initialWater, false, true, true)).toBe(initialWater)
    expect(stepWater(initialWater, true, false, true)).toBe(initialWater)
    expect(stepWater(initialWater, true, true, false)).toBe(initialWater)
  })

  it('stops exactly at the target under feedback and conserves water', () => {
    let water = initialWater
    for (let tick = 0; tick < 400; tick++) {
      water = stepWater(water, !atThreshold(water, 'target', targetWater), true, true)
    }
    expect(water.target).toBe(targetWater)
    expect(water.source + water.target).toBe(initialWater.source)
    expect(atThreshold(initialWater, 'source', targetWater)).toBe(true)
    const full = { source: 60, target: capacity }
    expect(stepWater(full, true, true, true)).toBe(full)
  })

  it('cuts the electrical pump branch when the level controller opens it', () => {
    const wiring: Wiring = {
      layout: { battery: { x: 18, y: 30 }, waterPump: { x: 76, y: 30 } },
      closed: false, trip: null, wires: [['battery:0', 'waterPump:0'], ['waterPump:1', 'battery:1']],
    }
    expect(measure(wiring).pumpPower).toBeCloseTo(1.3824)
    expect(measure(wiring, true, false).pumpPower).toBe(0)
  })
})

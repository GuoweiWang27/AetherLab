import { describe, expect, it } from 'vitest'
import { solveCircuit } from '../../src/engine/circuit'
import { measure, protect } from '../../src/adventure/ruinsState'
import type { Wiring } from '../../src/adventure/ruinsState'
import { initialSample, stepSample } from '../../src/adventure/thermostat'
import { batchComplete, batchSize, initialBatch, reachedLimit, stepBatch } from '../../src/adventure/transport'
import type { ControlRule } from '../../src/adventure/transport'

const source = { a: 'p', b: 'n', emf: 6, ohms: 1 }
const layout = { battery: { x: 18, y: 30 }, lamp: { x: 50, y: 70 }, switch: { x: 78, y: 30 }, copper: { x: 78, y: 70 }, glass: { x: 18, y: 70 } }
const loop: Wiring = {
  layout, closed: true, trip: null,
  wires: [['battery:0', 'switch:0'], ['switch:1', 'lamp:0'], ['lamp:1', 'battery:1']],
}

describe('steady-state DC', () => {
  it('solves series and parallel loads and conserves current at junctions', () => {
    const nodes = ['p', 'n', 'mid', 'q', 'r']
    const [battery, first, second, floating] = solveCircuit(nodes, [], [
      source, { a: 'p', b: 'mid', ohms: 5 }, { a: 'mid', b: 'n', ohms: 6 }, { a: 'q', b: 'r', ohms: 3 },
    ])
    expect(battery?.volts).toBeCloseTo(5.5)
    expect(first?.amps).toBeCloseTo(0.5)
    expect(second?.amps).toBeCloseTo(0.5)
    expect(floating?.amps).toBe(0)

    const [supply, left, right] = solveCircuit(nodes, [], [
      source, { a: 'p', b: 'n', ohms: 10 }, { a: 'p', b: 'n', ohms: 10 },
    ])
    expect(left?.amps).toBeCloseTo(0.5)
    expect(right?.amps).toBeCloseTo(0.5)
    expect(supply?.amps).toBeCloseTo(-1)
  })

  it('keeps open circuits dark and distinguishes copper from glass', () => {
    expect(measure({ ...loop, closed: false })).toMatchObject({ voltage: 6, current: 0, power: 0 })
    expect(measure({ ...loop, wires: [loop.wires[0]!] }).power).toBe(0)
    for (const material of ['copper', 'glass'] as const) {
      const wired = { ...loop, wires: [
        loop.wires[0]!, loop.wires[1]!, ['lamp:1', `${material}:0`] as const, [`${material}:1`, 'battery:1'] as const,
      ] }
      expect(measure(wired).power).toBeCloseTo(material === 'copper' ? 2.75 : 0)
    }
  })

  it('records the finite short-circuit current and cuts supply until reset', () => {
    const tripped = protect({ ...loop, wires: [...loop.wires, ['battery:0', 'battery:1']] })
    expect(tripped.trip).toBe(6)
    expect(measure(tripped)).toMatchObject({ voltage: 0, current: 0, power: 0 })
    expect(measure({ ...tripped, wires: loop.wires }).current).toBe(0)
    const restored = measure({ ...loop, trip: null })
    expect(restored.current).toBeCloseTo(0.5)
    expect(restored.power).toBeCloseTo(2.75)
  })

  it('uses measured heater power and cycles across the thermostat thresholds', () => {
    const wiring: Wiring = {
      ...loop, layout: { ...layout, heater: { x: 30, y: 30 } },
      wires: [['battery:0', 'switch:0'], ['switch:1', 'heater:0'], ['heater:1', 'battery:1']],
    }
    const power = measure(wiring).heaterPower
    expect(power).toBeCloseTo(2.109375)
    expect(measure(wiring, true, false).heaterPower).toBe(0)
    let sample = initialSample
    let resumed = false
    for (let i = 0; i < 600; i++) {
      const next = stepSample(sample, sample.demand ? power : 0, true)
      resumed ||= !sample.demand && next.demand
      sample = next
    }
    expect(resumed).toBe(true)
    expect(sample.held).toBeGreaterThan(120)
    expect(stepSample(sample, 0, false).held).toBe(0)
  })

  it('cuts feed while preserving the parallel collector branch', () => {
    const wiring: Wiring = { ...loop, layout: { ...layout, feeder: layout.lamp, collector: layout.copper }, wires: [
      ['battery:0', 'switch:0'], ['switch:1', 'feeder:0'], ['switch:1', 'collector:0'],
      ['feeder:1', 'battery:1'], ['collector:1', 'battery:1'],
    ] }
    expect(measure(wiring).feederPower).toBeGreaterThan(1)
    const stopped = measure(wiring, true, false)
    expect(stopped.feederPower).toBe(0)
    expect(stopped.collectorPower).toBeGreaterThan(1)
  })
})

describe('material transport', () => {
  function run(sensor: ControlRule['sensor'], collectorPowered: boolean) {
    const rule: ControlRule = { sensor, threshold: 12 }
    let batch = initialBatch
    for (let tick = 0; tick < 480; tick++) {
      batch = stepBatch(batch, rule, !reachedLimit(batch, rule), collectorPowered)
      expect(batchSize - batch.fed + batch.recovered + batch.rejected + batch.transit.length).toBe(batchSize)
    }
    return { batch, rule }
  }

  it('releases exactly the threshold when feedback counts at the feeder', () => {
    const { batch, rule } = run('fed', true)
    expect(batchComplete(batch, rule)).toBe(true)
  })

  it('models downstream overshoot and losses without a powered collector', () => {
    const late = run('recovered', true)
    expect(late.batch.recovered).toBeGreaterThan(12)
    expect(batchComplete(late.batch, late.rule)).toBe(false)
    const unpowered = run('fed', false)
    expect(unpowered.batch.rejected).toBe(12)
    expect(batchComplete(unpowered.batch, unpowered.rule)).toBe(false)
  })
})

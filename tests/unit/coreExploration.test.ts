import { describe, expect, it } from 'vitest'
import { initialPulseState, pulseAmbient, pulseMaxTemp, stepPulse } from '../../src/adventure/pulseCharger'
import { measure } from '../../src/adventure/ruinsState'
import { summarizeExploration } from '../../src/adventure/journal'
import { newChemBranch, newFoundry } from '../../src/adventure/chemState'
import { newCore } from '../../src/adventure/coreState'
import { newMathBranch } from '../../src/adventure/mathState'
import { newRuins } from '../../src/adventure/ruinsState'

describe('pulse charger model', () => {
  const chargerCircuit = {
    layout: { battery: { x: 20, y: 50 }, switch: { x: 50, y: 50 }, charger: { x: 80, y: 50 } },
    wires: [['battery:0', 'switch:0'], ['switch:1', 'charger:0'], ['charger:1', 'battery:1']] as [string, string][],
    closed: true,
    trip: null,
  }

  it('solves the 12 ohm core charger branch power accurately', () => {
    const reading = measure(chargerCircuit)
    expect(reading.current).toBeCloseTo(6 / 13, 4)
    expect(reading.chargerPower).toBeCloseTo((6 / 13) ** 2 * 12, 3)
  })

  it('overheats before reaching 100% under continuous power', () => {
    const power = measure(chargerCircuit).chargerPower
    let state = initialPulseState
    for (let i = 0; i < 400; i++) {
      state = stepPulse(state, power, { onTicks: 60, offTicks: 0 })
      if (state.overheated || state.completed) break
    }
    expect(state.overheated).toBe(true)
    expect(state.completed).toBe(false)
    expect(state.temperature).toBeGreaterThanOrEqual(pulseMaxTemp)
  })

  it('reaches 100% safely with a 50% duty cycle pulse', () => {
    const power = measure(chargerCircuit).chargerPower
    let state = initialPulseState
    for (let i = 0; i < 800; i++) {
      state = stepPulse(state, power, { onTicks: 30, offTicks: 30 })
      if (state.overheated || state.completed) break
    }
    expect(state.overheated).toBe(false)
    expect(state.completed).toBe(true)
    expect(state.charge).toBe(100)
    expect(state.peakTemperature).toBeLessThan(pulseMaxTemp)
  })

  it('does not charge or heat up when unpowered', () => {
    let state = initialPulseState
    for (let i = 0; i < 60; i++) state = stepPulse(state, 0, { onTicks: 30, offTicks: 30 })
    expect(state.charge).toBe(0)
    expect(state.temperature).toBe(pulseAmbient)
  })
})

describe('exploration journal summary', () => {
  it('tracks chapters, discoveries, achievements, and challenges accurately', () => {
    const fresh = summarizeExploration(
      { stage: 'survey', x: 77 },
      { active: false, stage: 'ore', x: 64 },
      newRuins,
      newCore,
      newMathBranch,
      { unlocked: [] },
      newChemBranch,
      newFoundry,
    )
    expect(fresh.chapters.filter((c) => c.unlocked)).toHaveLength(4)
    expect(fresh.discoveryCount).toBe(0)
    expect(fresh.achievementCount).toBe(0)
    expect(fresh.challengeCount).toBe(0)

    const completed = summarizeExploration(
      { stage: 'complete', x: 499 },
      { active: true, stage: 'done', x: 510 },
      { ...newRuins, active: true, opened: true, regulated: true, sorted: true, supplied: true },
      { ...newCore, active: true, crystal: true, charged: true, activated: true, logRead: true, cleanCharge: true },
      {
        ...newMathBranch,
        linearSolved: true,
        waveSolved: true,
        gatesSolved: true,
        binarySolved: true,
        graphSolved: true,
        recurrenceSolved: true,
        mathNoteRead: true,
      },
      { unlocked: [] },
      {
        ...newChemBranch,
        densitySolved: true,
        crystalSolved: true,
        dilutionSolved: true,
        catalysisSolved: true,
        titrationSolved: true,
        balanceSolved: true,
        chemNoteRead: true,
      },
      {
        ...newFoundry,
        annealSolved: true,
        distributionSolved: true,
        foundryNoteRead: true,
      },
    )
    expect(completed.chapters.every((c) => c.unlocked && c.completed)).toBe(true)
    expect(completed.discoveryCount).toBe(completed.discoveryTotal)
    expect(completed.achievementCount).toBe(completed.achievements.length)
    expect(completed.challengeCount).toBe(completed.challenges.length)
  })
})

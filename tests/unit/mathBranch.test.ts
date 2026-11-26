import { describe, expect, it } from 'vitest'
import {
  evaluateBinaryCode,
  evaluateLinearCalibration,
  evaluateLogicTruthTable,
  evaluateNetworkPath,
  evaluateRecurrence,
  evaluateWaveMatch,
} from '../../src/adventure/mathPuzzles'
import { computeTechPoints } from '../../src/adventure/techTree'
import { newCore } from '../../src/adventure/coreState'
import { newMathBranch } from '../../src/adventure/mathState'
import { newRuins } from '../../src/adventure/ruinsState'

describe('math branch puzzle models', () => {
  it('verifies linear calibration y = 2.5x - 10', () => {
    expect(evaluateLinearCalibration(1, 0).solved).toBe(false)
    expect(evaluateLinearCalibration(2.5, -10).solved).toBe(true)
  })

  it('verifies harmonic wave synthesis RMSE', () => {
    expect(evaluateWaveMatch({ a1: 1, f1: 1, a2: 0, f2: 2 }).solved).toBe(false)
    expect(evaluateWaveMatch({ a1: 1.5, f1: 1, a2: 0.5, f2: 3 }).solved).toBe(true)
  })

  it('verifies boolean logic truth table (A XOR B) AND C', () => {
    expect(evaluateLogicTruthTable('AND', 'OR').solved).toBe(false)
    const ok = evaluateLogicTruthTable('XOR', 'AND')
    expect(ok.matched).toBe(8)
    expect(ok.solved).toBe(true)
  })

  it('verifies 4-bit binary encoding with even parity', () => {
    expect(evaluateBinaryCode([true, false, true, true], false, 11).solved).toBe(false)
    expect(evaluateBinaryCode([true, false, true, true], true, 11).solved).toBe(true)
    expect(evaluateBinaryCode([false, true, true, false], false, 6).solved).toBe(true)
    expect(evaluateBinaryCode([true, true, false, true], true, 13).solved).toBe(true)
  })

  it('verifies shortest weighted path from S to T equals 9', () => {
    const suboptimal = evaluateNetworkPath(['S-A', 'A-C', 'C-T'])
    expect(suboptimal.reachesTarget).toBe(true)
    expect(suboptimal.totalWeight).toBe(11)
    expect(suboptimal.optimal).toBe(false)

    const best = evaluateNetworkPath(['S-B', 'B-A', 'A-D', 'D-C', 'C-T'])
    expect(best.reachesTarget).toBe(true)
    expect(best.totalWeight).toBe(9)
    expect(best.optimal).toBe(true)
  })

  it('verifies linear recurrence convergence to steady state 100', () => {
    expect(evaluateRecurrence(1.1, 10).diverged).toBe(true)
    const ok = evaluateRecurrence(0.5, 50)
    expect(ok.stable).toBe(true)
    expect(ok.solved).toBe(true)
  })

  it('awards 1 tech point per completed math puzzle immediately', () => {
    const stats = computeTechPoints(
      { stage: 'survey', x: 77 },
      { active: false, stage: 'ore', x: 64 },
      newRuins,
      newCore,
      { ...newMathBranch, linearSolved: true, waveSolved: true },
      { unlocked: ['home-calibration'] },
    )
    expect(stats.earned).toBe(2)
    expect(stats.spent).toBe(1)
    expect(stats.available).toBe(1)
  })
})

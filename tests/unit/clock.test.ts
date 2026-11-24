import { describe, expect, it } from 'vitest'
import { SimulationClock } from '../../src/engine/clock'
import type { SimulationSpeed } from '../../src/engine/clock'

function elapsedSecond(refreshRate: number, speed: SimulationSpeed) {
  const clock = new SimulationClock()
  let steps = 0
  for (let frame = 0; frame < refreshRate; frame++) steps += clock.advance(1000 / refreshRate, speed)
  return steps
}

describe('simulation clock', () => {
  it('advances 60 fixed steps per second at 60 Hz and 240 Hz', () => {
    expect(elapsedSecond(60, 1)).toBe(60)
    expect(elapsedSecond(240, 1)).toBe(60)
  })

  it('uses the selected speed independently of the frame cadence', () => {
    expect(elapsedSecond(144, 0.25)).toBe(15)
    expect(elapsedSecond(60, 2)).toBe(120)
    expect(elapsedSecond(240, 4)).toBe(240)
  })

  it('drops excess catch-up work and clears fractional progress on reset', () => {
    const clock = new SimulationClock()
    expect(clock.advance(10_000, 4)).toBe(8)
    expect(clock.advance(0, 4)).toBe(0)
    expect(clock.advance(10, 1)).toBe(0)
    clock.reset()
    expect(clock.advance(10, 1)).toBe(0)
  })
})

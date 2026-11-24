export const baseTicksPerSecond = 60
export const simulationSpeeds = [0.25, 0.5, 1, 2, 4] as const
export type SimulationSpeed = typeof simulationSpeeds[number]

const stepMilliseconds = 1000 / baseTicksPerSecond
const maxStepsPerFrame = 8
const maxFrameMilliseconds = 250

export class SimulationClock {
  private accumulated = 0

  advance(elapsed: number, speed: SimulationSpeed) {
    this.accumulated += Math.max(0, Math.min(elapsed, maxFrameMilliseconds)) * speed
    const due = Math.floor((this.accumulated + 1e-7) / stepMilliseconds)
    this.accumulated = Math.max(0, this.accumulated - due * stepMilliseconds)
    return Math.min(due, maxStepsPerFrame)
  }

  reset() { this.accumulated = 0 }
}

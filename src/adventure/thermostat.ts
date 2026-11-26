import { baseTicksPerSecond } from '../engine/clock'

export const warm = 27
export const cool = 25
export const initialSample = { temperature: 20, demand: true, held: 0, cycled: false }

export function stepSample(sample: typeof initialSample, power: number, connected: boolean) {
  const temperature = sample.temperature + (power - 0.08 * (sample.temperature - 20)) / (0.45 * baseTicksPerSecond)
  const demand = sample.demand ? temperature < warm : temperature <= cool
  const cycled = connected && (sample.cycled || !demand)
  const held = cycled && temperature >= cool - 0.1 && temperature <= warm + 0.1 ? sample.held + 1 : 0
  return { temperature, demand, held, cycled }
}

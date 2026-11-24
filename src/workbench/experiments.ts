import { ambientTemperature } from '../engine/thermal'
import type { World } from '../engine/world'

export const sampleLimit = 120

export interface ExperimentSample {
  tick: number
  count: number
  temperature: number
  reactions: number
}

export function sampleWorld(world: World): ExperimentSample {
  let sum = 0
  const cells = world.data
  const temperatures = world.temperatures
  for (let index = 0; index < cells.length; index++) {
    if (cells[index]) sum += temperatures[index]!
  }
  return { tick: world.tick, count: world.count, temperature: world.count ? sum / world.count : ambientTemperature, reactions: world.activity.total }
}

export const batchSize = 24
export const targetCount = 12
export const transitTicks = 48
const interval = 15

export interface ControlRule { sensor: 'off' | 'fed' | 'recovered'; threshold: number }
export interface Batch {
  fed: number
  recovered: number
  rejected: number
  transit: { id: number; remaining: number }[]
  countdown: number
}

export const initialBatch: Batch = { fed: 0, recovered: 0, rejected: 0, transit: [], countdown: 0 }

export function reachedLimit(batch: Batch, rule: ControlRule) {
  return rule.sensor !== 'off' && batch[rule.sensor] >= rule.threshold
}

export function stepBatch(batch: Batch, rule: ControlRule, feedPowered: boolean, collectorPowered: boolean): Batch {
  const transit: Batch['transit'] = []
  let recovered = batch.recovered
  let rejected = batch.rejected
  for (const item of batch.transit) {
    if (item.remaining > 1) transit.push({ ...item, remaining: item.remaining - 1 })
    else if (collectorPowered) recovered++
    else rejected++
  }
  const state = { ...batch, recovered, rejected, transit }
  if (!feedPowered || reachedLimit(state, rule) || batch.fed >= batchSize) return state
  if (batch.countdown > 0) return { ...state, countdown: batch.countdown - 1 }
  const fed = batch.fed + 1
  transit.push({ id: fed, remaining: transitTicks })
  return { ...state, fed, countdown: interval - 1 }
}

export function batchComplete(batch: Batch, rule: ControlRule) {
  return batch.recovered === targetCount && batch.rejected === 0 && batch.transit.length === 0 && reachedLimit(batch, rule)
}

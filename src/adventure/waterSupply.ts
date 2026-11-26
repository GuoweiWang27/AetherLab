export const initialWater = { source: 360, target: 0 }
export const targetWater = 180
export const capacity = 300

export const ports = ['source-out', 'pump-in', 'pump-out', 'valve-in', 'valve-out', 'target-in'] as const
export type Port = typeof ports[number]
export type Pipe = readonly [Port, Port]
export type Sensor = 'off' | 'source' | 'target'

export function completeRoute(pipes: readonly Pipe[]) {
  const from = new Map(pipes)
  let port: Port = 'source-out'
  const visited = new Set<Port>()
  while (!visited.has(port)) {
    visited.add(port)
    const next = from.get(port)
    if (next === 'target-in') return visited.has('pump-out') && visited.has('valve-out')
    if (next === 'pump-in') port = 'pump-out'
    else if (next === 'valve-in') port = 'valve-out'
    else return false
  }
  return false
}

export function atThreshold(water: typeof initialWater, sensor: Sensor, threshold: number) {
  return sensor !== 'off' && water[sensor] >= threshold
}

export function stepWater(water: typeof initialWater, powered: boolean, route: boolean, open: boolean) {
  if (!powered || !route || !open || water.source === 0 || water.target >= capacity) return water
  return { source: water.source - 1, target: water.target + 1 }
}

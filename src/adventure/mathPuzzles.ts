// Pure math models for Branch M (Mathematics & Logic Control)

// M1-1: Linear calibration y = k * x + b
export interface LinearTarget {
  k: number
  b: number
  samples: readonly number[]
}

export const linearCalibrationTarget: LinearTarget = {
  k: 2.5,
  b: -10,
  samples: [4, 12, 20],
}

export function evaluateLinearCalibration(k: number, b: number, target = linearCalibrationTarget) {
  const rows = target.samples.map((x) => {
    const expected = target.k * x + target.b
    const actual = k * x + b
    const error = Math.abs(actual - expected)
    return { x, expected, actual, error, ok: error < 0.05 }
  })
  return {
    rows,
    maxError: Math.max(...rows.map((r) => r.error)),
    solved: rows.every((r) => r.ok),
  }
}

// M1-2: Harmonic wave synthesis y(t) = a1 * sin(f1 * t) + a2 * sin(f2 * t)
export interface WaveParams {
  a1: number
  f1: number
  a2: number
  f2: number
}

export const waveTarget: WaveParams = {
  a1: 1.5,
  f1: 1,
  a2: 0.5,
  f2: 3,
}

export function sampleWave(params: WaveParams, points = 48): number[] {
  const out: number[] = []
  for (let i = 0; i < points; i++) {
    const t = (i / points) * Math.PI * 2
    out.push(params.a1 * Math.sin(params.f1 * t) + params.a2 * Math.sin(params.f2 * t))
  }
  return out
}

export function evaluateWaveMatch(params: WaveParams, target = waveTarget) {
  const expected = sampleWave(target)
  const actual = sampleWave(params)
  let sumSq = 0
  for (let i = 0; i < expected.length; i++) {
    const diff = actual[i]! - expected[i]!
    sumSq += diff * diff
  }
  const rmse = Math.sqrt(sumSq / expected.length)
  return { expected, actual, rmse, solved: rmse < 0.08 }
}

// M2-1: Boolean logic gate array (3 inputs A, B, C -> 2 gates -> output)
export type GateType = 'AND' | 'OR' | 'XOR' | 'NAND'

export function evalGate(type: GateType, a: boolean, b: boolean): boolean {
  switch (type) {
    case 'AND': return a && b
    case 'OR': return a || b
    case 'XOR': return a !== b
    case 'NAND': return !(a && b)
  }
}

// Target rule: (A XOR B) AND C -> safe interlock when exactly one of A/B is active AND master C is enabled
export function evaluateLogicTruthTable(gate1: GateType, gate2: GateType) {
  const rows: { a: number; b: number; c: number; expected: number; actual: number; ok: boolean }[] = []
  for (let mask = 0; mask < 8; mask++) {
    const a = Boolean(mask & 4)
    const b = Boolean(mask & 2)
    const c = Boolean(mask & 1)
    const expected = (a !== b) && c
    const mid = evalGate(gate1, a, b)
    const actual = evalGate(gate2, mid, c)
    rows.push({
      a: a ? 1 : 0,
      b: b ? 1 : 0,
      c: c ? 1 : 0,
      expected: expected ? 1 : 0,
      actual: actual ? 1 : 0,
      ok: actual === expected,
    })
  }
  return {
    rows,
    matched: rows.filter((r) => r.ok).length,
    solved: rows.every((r) => r.ok),
  }
}

// M2-2: 4-bit binary encoding + even parity bit
export const binaryChallenges = [
  { label: '通道 A · 频率 11', target: 11 },
  { label: '通道 B · 气压 6', target: 6 },
  { label: '通道 C · 校验 13', target: 13 },
] as const

export function evaluateBinaryCode(bits: readonly [boolean, boolean, boolean, boolean], parity: boolean, target: number) {
  const value = (bits[0] ? 8 : 0) + (bits[1] ? 4 : 0) + (bits[2] ? 2 : 0) + (bits[3] ? 1 : 0)
  const ones = bits.filter(Boolean).length + (parity ? 1 : 0)
  const parityOk = ones % 2 === 0
  return {
    value,
    parityOk,
    valueOk: value === target,
    solved: value === target && parityOk,
  }
}

// M3-1: Shortest path on a 6-node weighted directed graph
export interface GraphEdge {
  id: string
  from: string
  to: string
  weight: number
}

export const networkNodes = [
  { id: 'S', label: '起点 S', x: 70, y: 120 },
  { id: 'A', label: '节点 A', x: 210, y: 52 },
  { id: 'B', label: '节点 B', x: 210, y: 188 },
  { id: 'C', label: '节点 C', x: 380, y: 52 },
  { id: 'D', label: '节点 D', x: 380, y: 188 },
  { id: 'T', label: '核心 T', x: 520, y: 120 },
] as const

export const networkEdges: readonly GraphEdge[] = [
  { id: 'S-A', from: 'S', to: 'A', weight: 4 },
  { id: 'S-B', from: 'S', to: 'B', weight: 2 },
  { id: 'B-A', from: 'B', to: 'A', weight: 1 },
  { id: 'A-C', from: 'A', to: 'C', weight: 5 },
  { id: 'B-D', from: 'B', to: 'D', weight: 7 },
  { id: 'A-D', from: 'A', to: 'D', weight: 3 },
  { id: 'D-C', from: 'D', to: 'C', weight: 1 },
  { id: 'C-T', from: 'C', to: 'T', weight: 2 },
  { id: 'D-T', from: 'D', to: 'T', weight: 5 },
] as const

// Optimal path: S -> B (2) -> A (1) -> D (3) -> C (1) -> T (2) = 9
export const optimalNetworkCost = 9

export function evaluateNetworkPath(selectedEdgeIds: readonly string[]) {
  const edgeMap = new Map(networkEdges.map((e) => [e.id, e]))
  const chosen = selectedEdgeIds.map((id) => edgeMap.get(id)).filter((e): e is GraphEdge => Boolean(e))
  const totalWeight = chosen.reduce((sum, e) => sum + e.weight, 0)

  // Verify chosen edges form a simple path from S to T
  let current = 'S'
  const used = new Set<string>()
  let validChain = chosen.length > 0
  while (validChain && current !== 'T') {
    const outgoing = chosen.filter((e) => e.from === current && !used.has(e.id))
    if (outgoing.length !== 1) {
      validChain = false
      break
    }
    const edge = outgoing[0]!
    used.add(edge.id)
    current = edge.to
  }
  const reachesTarget = validChain && current === 'T' && used.size === chosen.length
  return {
    totalWeight,
    reachesTarget,
    optimal: reachesTarget && totalWeight === optimalNetworkCost,
  }
}

// M3-2: Iterative recurrence convergence x_{n+1} = a * x_n + c starting from x_0 = 20
// Target steady state: x* = c / (1 - a) = 100, with |a| < 1 and converged within 12 steps (|x_12 - 100| < 0.5)
export const recurrenceInitial = 20
export const recurrenceTarget = 100

export function evaluateRecurrence(a: number, c: number, steps = 12) {
  const values: number[] = [recurrenceInitial]
  let current = recurrenceInitial
  let diverged = false
  for (let i = 0; i < steps; i++) {
    current = a * current + c
    if (!Number.isFinite(current) || Math.abs(current) > 500) {
      diverged = true
      values.push(Math.max(-500, Math.min(500, current)))
      break
    }
    values.push(current)
  }
  const finalValue = values[values.length - 1]!
  const steadyState = Math.abs(1 - a) > 1e-6 ? c / (1 - a) : Number.POSITIVE_INFINITY
  const isDiverging = diverged || Math.abs(a) >= 1
  const stable = !isDiverging
  const solved = stable && Math.abs(finalValue - recurrenceTarget) <= 0.5 && Math.abs(steadyState - recurrenceTarget) <= 0.5
  return { values, finalValue, steadyState, stable, diverged: isDiverging, solved }
}

export interface Branch {
  a: string
  b: string
  ohms: number
  emf?: number
}

export type Wire = readonly [string, string]

/** Solve steady-state DC for positive resistances, with a separate reference in each island. */
export function solveCircuit(terminals: readonly string[], wires: readonly Wire[], branches: readonly Branch[]) {
  const parents = new Map(terminals.map((id) => [id, id]))
  function root(id: string): string {
    const parent = parents.get(id)!
    return parent === id ? id : root(parent)
  }
  for (const [a, b] of wires) parents.set(root(a), root(b))
  const nodes = [...new Set(terminals.map(root))]
  const island = new Map(nodes.map((id) => [id, new Set([id])]))
  for (const { a, b } of branches) {
    const left = island.get(root(a))!
    const right = island.get(root(b))!
    if (left === right) continue
    for (const node of right) {
      left.add(node)
      island.set(node, left)
    }
  }
  const unknowns = nodes.filter((node) => island.get(node)!.values().next().value !== node)
  const indexes = new Map(unknowns.map((id, index) => [id, index]))
  const size = unknowns.length
  const matrix = unknowns.map(() => new Float64Array(size + 1))
  for (const { a, b, ohms, emf = 0 } of branches) {
    const from = root(a)
    const to = root(b)
    if (from === to) continue
    const i = indexes.get(from)
    const j = indexes.get(to)
    const conductance = 1 / ohms
    if (i !== undefined) {
      const row = matrix[i]!
      row[i] = row[i]! + conductance
      row[size] = row[size]! + emf * conductance
      if (j !== undefined) row[j] = row[j]! - conductance
    }
    if (j !== undefined) {
      const row = matrix[j]!
      row[j] = row[j]! + conductance
      row[size] = row[size]! - emf * conductance
      if (i !== undefined) row[i] = row[i]! - conductance
    }
  }
  // Removing one reference per island makes the conductance matrix positive definite.
  for (let pivot = 0; pivot < size; pivot++) {
    const row = matrix[pivot]!
    for (let next = pivot + 1; next < size; next++) {
      const below = matrix[next]!
      const ratio = below[pivot]! / row[pivot]!
      for (let column = pivot + 1; column <= size; column++) below[column] = below[column]! - ratio * row[column]!
    }
  }
  const voltage = new Float64Array(size)
  for (let i = size - 1; i >= 0; i--) {
    const row = matrix[i]!
    let result = row[size]!
    for (let j = i + 1; j < size; j++) result -= row[j]! * voltage[j]!
    voltage[i] = result / row[i]!
  }
  const potential = (id: string) => voltage[indexes.get(root(id)) ?? -1] ?? 0
  return branches.map(({ a, b, ohms, emf = 0 }) => {
    const volts = potential(a) - potential(b)
    const amps = (volts - emf) / ohms
    return { volts, amps, watts: volts * amps }
  })
}

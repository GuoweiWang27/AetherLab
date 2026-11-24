import { MaterialId, materialRules, materials } from './materials'

export const solid = Uint8Array.from(materials, ({ motion }) => Number(motion === 'static'))

export class SolidGravity {
  private readonly labels: Uint32Array
  private readonly members: Int32Array

  constructor(private readonly width: number, private readonly cells: Uint8Array) {
    this.labels = new Uint32Array(cells.length)
    this.members = new Int32Array(cells.length)
  }

  step(swap: (source: number, destination: number) => void) {
    this.labels.fill(0)
    let component = 0
    let moved = false
    let looseSupport = false

    for (let root = this.cells.length - 1; root >= 0; root--) {
      if (this.labels[root] || !solid[this.cells[root] as MaterialId]) continue
      const label = ++component
      const size = this.collect(root, label)
      let fixed = false
      let supported = false

      for (let i = 0; i < size; i++) {
        const index = this.members[i]!
        const below = index + this.width
        if (below >= this.cells.length) {
          fixed = true
          break
        }
        if (this.labels[below] === label) continue
        const target = this.cells[below] as MaterialId
        if (solid[target]) {
          fixed = true
          break
        }
        if (target === MaterialId.Air) continue

        const rules = materialRules[target]
        const source = this.cells[index] as MaterialId
        if (rules.motion === 'powder' || (rules.motion === 'liquid' && rules.density >= materialRules[source].density)) {
          supported = true
        }
      }

      if (fixed || supported) {
        looseSupport ||= !fixed && supported
        continue
      }

      // Shift each original vertical run bottom-first. The displaced medium travels to the vacated top.
      for (let i = 0; i < size; i++) {
        let index = this.members[i]!
        if (this.labels[index + this.width] === label) continue
        do {
          swap(index, index + this.width)
          index -= this.width
        } while (index >= 0 && this.labels[index] === label)
      }
      for (let i = 0; i < size; i++) this.labels[this.members[i]! + this.width] = label
      moved = true
    }

    return { moved, looseSupport }
  }

  private collect(root: number, label: number) {
    const { width, cells, labels, members } = this
    let size = 0
    const visit = (index: number) => {
      if (!labels[index] && solid[cells[index] as MaterialId]) {
        labels[index] = label
        members[size++] = index
      }
    }

    visit(root)
    for (let i = 0; i < size; i++) {
      const index = members[i]!
      const x = index % width
      if (x > 0) visit(index - 1)
      if (x + 1 < width) visit(index + 1)
      if (index >= width) visit(index - width)
      if (index + width < cells.length) visit(index + width)
    }
    return size
  }
}

import { MaterialId, materials } from './materials'

export const stirringDuration = 36
export const stirringFactor = 1.75

const liquid = Uint8Array.from(materials, ({ motion }) => Number(motion === 'liquid'))
const mixable = Uint8Array.from(materials, ({ motion, code }) => Number(
  motion === 'liquid' || motion === 'empty' || code === MaterialId.Salt,
))

export class Stirring {
  readonly until: Uint32Array
  private pass = 0

  constructor(private readonly width: number, length: number) {
    this.until = new Uint32Array(length)
  }

  clear() {
    this.until.fill(0)
    this.pass = 0
  }

  get phase() { return this.pass & 7 }

  restore(until: Uint32Array, phase: number) {
    this.until.set(until)
    this.pass = phase
  }

  brush(cells: Uint8Array, tick: number, swap: (first: number, second: number) => void) {
    const phase = this.pass++ & 7
    const xParity = phase & 1
    const yParity = (phase >>> 1) & 1
    const clockwise = phase < 4
    const expires = tick + stirringDuration
    const { width, until } = this

    return (index: number) => {
      if (liquid[cells[index]!]) until[index] = expires
      const x = index % width
      if ((x & 1) !== xParity || (Math.floor(index / width) & 1) !== yParity || x + 1 >= width) return false
      const right = index + 1
      const below = index + width
      const diagonal = below + 1
      if (diagonal >= cells.length) return false
      const a = cells[index]!
      const b = cells[right]!
      const c = cells[diagonal]!
      const d = cells[below]!
      if (!(mixable[a] && mixable[b] && mixable[c] && mixable[d])) return false
      if (!(liquid[a] || liquid[b] || liquid[c] || liquid[d])) return false

      // Offset non-overlapping squares on successive strokes to pull fluid across their previous edges.
      swap(index, clockwise ? right : below)
      swap(index, diagonal)
      swap(index, clockwise ? below : right)
      until[index] = expires
      until[right] = expires
      until[below] = expires
      until[diagonal] = expires
      return true
    }
  }
}

import { MaterialId, materialRules } from './materials'

export const worldSize = { width: 512, height: 288 } as const
export const defaultSeed = 0xa37e2026

export interface Cell {
  x: number
  y: number
}

const liquidReach = 4
const mobile = Uint8Array.from(Object.values(materialRules), ({ motion }) => Number(motion === 'powder' || motion === 'liquid'))

export class World {
  private readonly cells: Uint8Array
  private readonly updated: Uint32Array
  private readonly seed: number
  private randomState: number
  private stamp = 0
  private tickValue = 0
  private revisionValue = 0
  private particleCount = 0
  private mobileCount = 0

  constructor(readonly width: number = worldSize.width, readonly height: number = worldSize.height, seed = defaultSeed) {
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
      throw new RangeError('World dimensions must be positive integers.')
    }
    this.cells = new Uint8Array(width * height)
    this.updated = new Uint32Array(this.cells.length)
    this.seed = seed >>> 0 || defaultSeed
    this.randomState = this.seed
  }

  get data(): Readonly<Uint8Array> { return this.cells }
  get count() { return this.particleCount }
  get tick() { return this.tickValue }
  get revision() { return this.revisionValue }

  read(x: number, y: number): MaterialId | null {
    return this.contains(x, y) ? this.cells[y * this.width + x] as MaterialId : null
  }

  set(x: number, y: number, material: MaterialId) {
    if (this.contains(x, y) && this.write(y * this.width + x, material)) this.revisionValue++
  }

  stroke(from: Cell, to: Cell, radius: number, material: MaterialId) {
    const left = Math.max(0, Math.floor(Math.min(from.x, to.x) - radius))
    const right = Math.min(this.width - 1, Math.ceil(Math.max(from.x, to.x) + radius))
    const top = Math.max(0, Math.floor(Math.min(from.y, to.y) - radius))
    const bottom = Math.min(this.height - 1, Math.ceil(Math.max(from.y, to.y) + radius))
    const dx = to.x - from.x
    const dy = to.y - from.y
    const lengthSquared = dx * dx + dy * dy || 1
    const radiusSquared = radius * radius
    let changed = false

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * this.width + x
        if (material !== MaterialId.Air && this.cells[index] !== MaterialId.Air) continue
        const offsetX = x - from.x
        const offsetY = y - from.y
        const fraction = Math.min(1, Math.max(0, (offsetX * dx + offsetY * dy) / lengthSquared))
        const distanceX = offsetX - dx * fraction
        const distanceY = offsetY - dy * fraction
        if (distanceX * distanceX + distanceY * distanceY <= radiusSquared && this.write(index, material)) {
          changed = true
        }
      }
    }

    if (changed) this.revisionValue++
  }

  clear() {
    if (this.particleCount) {
      this.cells.fill(MaterialId.Air)
      this.particleCount = 0
      this.mobileCount = 0
      this.revisionValue++
    }
    this.tickValue = 0
    this.randomState = this.seed
  }

  step() {
    this.tickValue++
    if (this.mobileCount === 0) return

    this.stamp = ((this.stamp + 1) >>> 0) || 1
    if (this.stamp === 1) this.updated.fill(0)
    let moved = false

    for (let y = this.height - 1; y >= 0; y--) {
      const scan = this.direction()
      const start = scan === 1 ? 0 : this.width - 1
      const end = scan === 1 ? this.width : -1
      for (let x = start; x !== end; x += scan) {
        const index = y * this.width + x
        const material = this.cells[index] as MaterialId
        if (!mobile[material] || this.updated[index] === this.stamp) continue

        const target = this.destination(x, y, index, material)
        if (target < 0) continue

        const displaced = this.cells[target] as MaterialId
        this.cells[target] = material
        this.cells[index] = displaced
        this.updated[target] = this.stamp
        if (displaced !== MaterialId.Air) this.updated[index] = this.stamp
        moved = true
      }
    }

    if (moved) this.revisionValue++
  }

  private contains(x: number, y: number) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < this.width && y >= 0 && y < this.height
  }

  private write(index: number, material: MaterialId) {
    const old = this.cells[index] as MaterialId
    if (old === material) return false
    this.cells[index] = material
    this.particleCount += Number(material !== MaterialId.Air) - Number(old !== MaterialId.Air)
    this.mobileCount += (mobile[material] ?? 0) - (mobile[old] ?? 0)
    return true
  }

  private direction() {
    let value = this.randomState
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    this.randomState = value
    return value & 1 ? 1 : -1
  }

  private destination(x: number, y: number, index: number, material: MaterialId) {
    const down = y + 1 < this.height ? index + this.width : -1
    if (down >= 0 && this.canFallInto(material, down)) return down

    const preferred = this.direction()
    if (down >= 0) {
      const solidBelow = materialRules[this.cells[down] as MaterialId].motion === 'static'
      for (let attempt = 0; attempt < 2; attempt++) {
        const direction = attempt === 0 ? preferred : -preferred
        const next = x + direction
        if (next < 0 || next >= this.width) continue
        const solidBeside = materialRules[this.cells[index + direction] as MaterialId].motion === 'static'
        if (!(solidBelow && solidBeside) && this.canFallInto(material, down + direction)) return down + direction
      }
    }

    return materialRules[material].motion === 'liquid' ? this.liquidDestination(x, index, down, preferred) : -1
  }

  private canFallInto(material: MaterialId, index: number) {
    const target = this.cells[index] as MaterialId
    if (target === MaterialId.Air) return true
    return this.updated[index] !== this.stamp
      && materialRules[target].motion === 'liquid'
      && materialRules[material].density > materialRules[target].density
  }

  private liquidDestination(x: number, index: number, down: number, preferred: number) {
    const first = this.flowDistance(x, index, down, preferred)
    const second = this.flowDistance(x, index, down, -preferred)
    // Positive distances lead to a drop. Negative distances only spread on the same level.
    if (first > 0 && (second <= 0 || first <= second)) return index + first * preferred
    if (second > 0) return index - second * preferred
    if (first !== 0 || second !== 0) {
      const direction = first !== 0 ? preferred : -preferred
      return index + direction
    }
    return -1
  }

  private flowDistance(x: number, index: number, down: number, direction: number) {
    let distance = 1
    for (; distance <= liquidReach; distance++) {
      const offset = distance * direction
      const next = x + offset
      if (next < 0 || next >= this.width || this.cells[index + offset] !== MaterialId.Air) break
      if (down >= 0 && this.cells[down + offset] === MaterialId.Air) return distance
    }
    return 1 - distance
  }
}

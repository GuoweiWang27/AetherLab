import { MaterialId, materialRules, materials } from './materials'
import type { ReactionId } from './reactionCatalog'

export const ambientTemperature = 20
export const minimumTemperature = -100
export const maximumTemperature = 1500
export const brushHeat = 28

const conductivity = Float32Array.from(materials, ({ conductivity: value }) => value ?? 0.32)
const conductance = 0.14
const ambientEpsilon = 0.04
const air = MaterialId.Air

export class ThermalField {
  readonly values: Float32Array
  private readonly next: Float32Array
  private readonly height: number
  private left: number
  private right = -1
  private top: number
  private bottom = -1
  active = false
  revision = 0

  constructor(private readonly width: number, length: number) {
    this.values = new Float32Array(length).fill(ambientTemperature)
    this.next = new Float32Array(length)
    this.height = length / width
    this.left = width
    this.top = this.height
  }

  set(index: number, value: number) {
    if (!Number.isFinite(value)) return false
    const safe = Math.fround(Math.max(minimumTemperature, Math.min(maximumTemperature, value)))
    if (this.values[index] === safe) return false
    if (safe !== ambientTemperature && this.values[index] === ambientTemperature) this.include(index)
    this.values[index] = safe
    this.active = true
    this.revision++
    return true
  }

  reset(index: number, material: MaterialId) {
    this.set(index, materialRules[material].defaultTemperature ?? ambientTemperature)
  }

  swap(a: number, b: number) {
    if (!this.active) return
    const first = this.values[a] ?? ambientTemperature
    const second = this.values[b] ?? ambientTemperature
    if (first === second) return
    if (first === ambientTemperature) this.include(a)
    if (second === ambientTemperature) this.include(b)
    this.values[a] = second
    this.values[b] = first
    this.revision++
  }

  clear() {
    if (!this.active) return
    this.values.fill(ambientTemperature)
    this.active = false
    this.clearBounds()
    this.revision++
  }

  diffuse(cells: Uint8Array) {
    if (!this.active) return
    const { values, next, width } = this
    const left = Math.max(0, this.left - 1)
    const right = Math.min(width - 1, this.right + 1)
    const top = Math.max(0, this.top - 1)
    const bottom = Math.min(this.height - 1, this.bottom + 1)
    next.set(values)
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * width + x
        const temperature = values[index]!
        const source = conductivity[cells[index]!]!
        const beside = index + 1
        const below = index + width
        if (x < right && values[beside] !== temperature) {
          const flow = (values[beside]! - temperature) * Math.min(source, conductivity[cells[beside]!]!) * conductance
          next[index] = next[index]! + flow
          next[beside] = next[beside]! - flow
        }
        if (y < bottom && values[below] !== temperature) {
          const flow = (values[below]! - temperature) * Math.min(source, conductivity[cells[below]!]!) * conductance
          next[index] = next[index]! + flow
          next[below] = next[below]! - flow
        }
      }
    }

    let changed = false
    this.clearBounds()
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * width + x
        const difference = next[index]! - ambientTemperature
        const loss = cells[index] === air ? 0.009 : 0.0015
        const temperature = Math.abs(difference) < ambientEpsilon
          ? ambientTemperature
          : Math.fround(ambientTemperature + difference * (1 - loss))
        changed ||= values[index] !== temperature
        if (temperature !== ambientTemperature) this.includePoint(x, y)
        values[index] = temperature
      }
    }
    this.active = this.right >= this.left
    if (changed) this.revision++
  }

  private clearBounds() {
    this.left = this.width
    this.right = -1
    this.top = this.height
    this.bottom = -1
  }

  private include(index: number) {
    this.includePoint(index % this.width, Math.floor(index / this.width))
  }

  private includePoint(x: number, y: number) {
    if (x < this.left) this.left = x
    if (x > this.right) this.right = x
    if (y < this.top) this.top = y
    if (y > this.bottom) this.bottom = y
  }
}

export const phaseCapable = Uint8Array.from(materials, ({ code }) => Number(
  code === MaterialId.Water || code === MaterialId.Ice || code === MaterialId.Steam || code === MaterialId.Lava,
))

const freeze = { product: MaterialId.Ice, id: 'water-freezes' } as const
const melt = { product: MaterialId.Water, id: 'ice-melts' } as const
const vaporize = { product: MaterialId.Steam, id: 'water-vaporizes' } as const
const condense = { product: MaterialId.Water, id: 'steam-condenses' } as const
const solidify = { product: MaterialId.Stone, id: 'lava-solidifies' } as const

export function phaseTransition(material: MaterialId, temperature: number): { product: MaterialId; id: ReactionId } | undefined {
  if (material === MaterialId.Water && temperature <= -2) return freeze
  if (material === MaterialId.Water && temperature >= 102) return vaporize
  if (material === MaterialId.Ice && temperature >= 2) return melt
  if (material === MaterialId.Steam && temperature <= 94) return condense
  if (material === MaterialId.Lava && temperature <= 690) return solidify
  return undefined
}

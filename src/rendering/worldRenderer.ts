import type { World } from '../engine/world'
import { MaterialId, materials } from '../engine/materials'
import { minimumTemperature } from '../engine/thermal'
import { thermalPixels } from './thermalPalette'
import { reactionLegend } from '../engine/reactionCatalog'
import { reactionHighlightTicks } from '../engine/reactionActivity'
import { saltCapacity } from '../engine/solution'

export type ViewMode = 'material' | 'thermal' | 'reaction'

const shades = [1, 0.88, 0.95, 1.06] as const
const paletteBytes = new Uint8ClampedArray((Math.max(...materials.map(({ code }) => code)) + 1) * shades.length * 4)
const palette = new Uint32Array(paletteBytes.buffer)
const mutedBytes = new Uint8ClampedArray(paletteBytes.length)
const mutedPalette = new Uint32Array(mutedBytes.buffer)
const burnable = Uint8Array.from(materials, ({ fuel }) => Number(Boolean(fuel)))

function colors(bytes: number[]) {
  return new Uint32Array(new Uint8Array(bytes).buffer)
}
const flameColors = colors([255, 205, 101, 247, 255, 126, 54, 245, 255, 235, 166, 248, 238, 86, 38, 235])
const emberColors = colors([205, 84, 40, 255, 172, 57, 33, 255, 227, 120, 50, 255, 140, 52, 32, 255])

for (const { code, color, opacity = 1 } of materials) {
  if (code === MaterialId.Air) continue
  const red = Number.parseInt(color.slice(1, 3), 16)
  const green = Number.parseInt(color.slice(3, 5), 16)
  const blue = Number.parseInt(color.slice(5, 7), 16)
  shades.forEach((shade, index) => {
    paletteBytes.set([red * shade, green * shade, blue * shade, 255 * opacity], (code * shades.length + index) * 4)
    mutedBytes.set([red * 0.7, green * 0.7, blue * 0.7, 142 * opacity], (code * shades.length + index) * 4)
  })
}

const solutionBytes = new Uint8ClampedArray((saltCapacity + 1) * shades.length * 4)
const solutionPalette = new Uint32Array(solutionBytes.buffer)
const mutedSolutionBytes = new Uint8ClampedArray((saltCapacity + 1) * 4)
const mutedSolutionPalette = new Uint32Array(mutedSolutionBytes.buffer)
for (let mass = 0; mass <= saltCapacity; mass++) {
  const ratio = Math.sqrt(mass / saltCapacity)
  for (let shade = 0; shade < shades.length; shade++) {
    const index = (mass * shades.length + shade) * 4
    for (let channel = 0; channel < 3; channel++) {
      const water = paletteBytes[(MaterialId.Water * shades.length + shade) * 4 + channel]!
      const brine = paletteBytes[(MaterialId.Saltwater * shades.length + shade) * 4 + channel]!
      const color = water + (brine - water) * ratio
      solutionBytes[index + channel] = color
      if (shade === 0) mutedSolutionBytes[mass * 4 + channel] = color * 0.7
    }
    solutionBytes[index + 3] = 255
  }
  mutedSolutionBytes[mass * 4 + 3] = 142
}

const signalAges = 6
const signalPalette = reactionLegend.reduce((entries, { code, color }) => {
  const rgb = [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16))
  entries[code] = colors(Array.from({ length: signalAges }, (_, age) => [...rgb, 255 - age * 28]).flat())
  return entries
}, [] as Uint32Array[])

export function createWorldRenderer(canvas: HTMLCanvasElement, world: World, view: ViewMode) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}

  const image = context.createImageData(world.width, world.height)
  const pixels = new Uint32Array(image.data.buffer)
  let rendered = -1
  let renderedPhase = -1

  if (view === 'thermal') {
    return () => {
      if (rendered === world.thermalRevision) return
      const temperatures = world.temperatures
      for (let index = 0; index < temperatures.length; index++) {
        pixels[index] = thermalPixels[Math.round(temperatures[index]!) - minimumTemperature] ?? 0
      }
      context.putImageData(image, 0, 0)
      rendered = world.thermalRevision
    }
  }

  if (view === 'reaction') {
    let renderedTotal = -1
    return () => {
      const active = world.tick - world.activity.newestTick < reactionHighlightTicks
      const phase = active ? world.tick >>> 2 : -1
      if (rendered === world.revision && renderedPhase === phase && renderedTotal === world.activity.total) return
      const cells = world.data
      const salt = world.saltMass
      const ticks = world.activity.markedTicks
      const kinds = world.activity.markedKinds
      for (let index = 0; index < cells.length; index++) {
        const time = active ? ticks[index]! : 0
        const age = world.tick + 1 - time
        const signal = time && age < reactionHighlightTicks ? signalPalette[kinds[index]!]?.[age >>> 3] : undefined
        const material = cells[index]!
        const base = material === MaterialId.Saltwater ? mutedSolutionPalette[salt[index]!] : mutedPalette[material * shades.length]
        pixels[index] = signal ?? base ?? 0
      }
      context.putImageData(image, 0, 0)
      rendered = world.revision
      renderedPhase = phase
      renderedTotal = world.activity.total
    }
  }

  return () => {
    const phase = world.hasFlames ? world.tick >>> 2 : -1
    if (rendered === world.revision && renderedPhase === phase) return
    const cells = world.data
    const lives = world.lifetimes
    const salt = world.saltMass
    for (let index = 0; index < cells.length; index++) {
      const material = cells[index] ?? MaterialId.Air
      const shade = ((Math.imul(index ^ (index >>> 8), 0x9e3779b1)) >>> 28) & 3
      const flameShade = (shade + phase) & 3
      if (material === MaterialId.Fire) pixels[index] = flameColors[flameShade] ?? 0
      else if (burnable[material] && lives[index]) pixels[index] = emberColors[flameShade] ?? 0
      else if (material === MaterialId.Saltwater) pixels[index] = solutionPalette[salt[index]! * shades.length + shade] ?? 0
      else pixels[index] = palette[material * shades.length + shade] ?? 0
    }
    context.putImageData(image, 0, 0)
    rendered = world.revision
    renderedPhase = phase
  }
}

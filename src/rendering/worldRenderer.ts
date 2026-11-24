import type { World } from '../engine/world'
import { MaterialId, materials } from '../engine/materials'
import { minimumTemperature } from '../engine/thermal'
import { thermalPixels } from './thermalPalette'

const shades = [1, 0.88, 0.95, 1.06] as const
const paletteBytes = new Uint8ClampedArray((Math.max(...materials.map(({ code }) => code)) + 1) * shades.length * 4)
const palette = new Uint32Array(paletteBytes.buffer)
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
  })
}

export function createWorldRenderer(canvas: HTMLCanvasElement, world: World, thermalView: boolean) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}

  const image = context.createImageData(world.width, world.height)
  const pixels = new Uint32Array(image.data.buffer)
  let rendered = -1
  let renderedPhase = -1

  if (thermalView) {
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

  return () => {
    const phase = world.hasFlames ? world.tick >>> 2 : -1
    if (rendered === world.revision && renderedPhase === phase) return
    const cells = world.data
    const lives = world.lifetimes
    for (let index = 0; index < cells.length; index++) {
      const material = cells[index] ?? MaterialId.Air
      const shade = ((Math.imul(index ^ (index >>> 8), 0x9e3779b1)) >>> 28) & 3
      const flameShade = (shade + phase) & 3
      if (material === MaterialId.Fire) pixels[index] = flameColors[flameShade] ?? 0
      else if (burnable[material] && lives[index]) pixels[index] = emberColors[flameShade] ?? 0
      else pixels[index] = palette[material * shades.length + shade] ?? 0
    }
    context.putImageData(image, 0, 0)
    rendered = world.revision
    renderedPhase = phase
  }
}

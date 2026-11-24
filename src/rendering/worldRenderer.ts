import type { World } from '../engine/world'
import { MaterialId } from '../engine/materials'
import { materials } from '../workbench/materials'

const shades = [1, 0.88, 0.95, 1.06] as const
const paletteBytes = new Uint8ClampedArray((Math.max(...materials.map(({ code }) => code)) + 1) * shades.length * 4)
const palette = new Uint32Array(paletteBytes.buffer)

for (const { code, color } of materials) {
  if (code === MaterialId.Air) continue
  const red = Number.parseInt(color.slice(1, 3), 16)
  const green = Number.parseInt(color.slice(3, 5), 16)
  const blue = Number.parseInt(color.slice(5, 7), 16)
  shades.forEach((shade, index) => {
    paletteBytes.set([red * shade, green * shade, blue * shade, 255], (code * shades.length + index) * 4)
  })
}

export function createWorldRenderer(canvas: HTMLCanvasElement, world: World) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}

  const image = context.createImageData(world.width, world.height)
  const pixels = new Uint32Array(image.data.buffer)
  let rendered = -1

  return () => {
    if (rendered === world.revision) return
    const cells = world.data
    for (let index = 0; index < cells.length; index++) {
      const material = cells[index] ?? MaterialId.Air
      const shade = ((Math.imul(index ^ (index >>> 8), 0x9e3779b1)) >>> 28) & 3
      pixels[index] = palette[material * shades.length + shade] ?? 0
    }
    context.putImageData(image, 0, 0)
    rendered = world.revision
  }
}

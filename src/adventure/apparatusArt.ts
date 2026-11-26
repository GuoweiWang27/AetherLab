import { MaterialId as M } from '../engine/materials'
import type { World } from '../engine/world'
import { copperMeltingPoint } from './smelting'

export type Apparatus = 'separator' | 'smelter'
export type DeviceArt = 'heater' | 'condenser' | 'furnace' | 'mold' | 'pump' | 'valve'
export const apparatusSize = { width: 600, height: 270 } as const

const outline = '#9db4be'
const edge = '#6e8b98'
const brass = '#e1ad76'
const blue = '#9ddfeb'

function shape(context: CanvasRenderingContext2D, path: string, stroke: string, width = 1.5, fill?: string) {
  const drawing = new Path2D(path)
  if (fill) {
    context.fillStyle = fill
    context.fill(drawing)
  }
  context.strokeStyle = stroke
  context.lineWidth = width
  context.stroke(drawing)
}

export function paintDevice(context: CanvasRenderingContext2D, device: DeviceArt, running: boolean) {
  context.setTransform(2, 0, 0, 2, 0, 0)
  context.clearRect(0, 0, 150, 72)
  context.lineJoin = 'round'
  context.lineCap = 'round'
  if (device === 'heater') {
    shape(context, 'M23 56h103v8H23Z M28 64v5m93-5v5', edge, 2, '#263844')
    shape(context, 'M19 22h110l9 11-9 24H19L11 33Z', outline, 2, '#253c48')
    shape(context, 'M11 33h127M21 47h34', edge)
    shape(context, 'M29 25h80M34 29h70', brass, 2.5)
    shape(context, 'M114 43a5 5 0 1 0 10 0a5 5 0 1 0-10 0', brass, 1.5, running ? '#f5b365' : '#6d5b4b')
    if (running) shape(context, 'M46 17q-5-7 0-14m21 14q-5-7 0-14m21 14q-5-7 0-14', '#ffba76', 2)
  } else if (device === 'condenser') {
    shape(context, 'M9 37h19m94 0h17v13M40 16V7h16m51 49v9h15', outline, 4)
    shape(context, 'M25 17h96q7 0 7 8v22q0 8-7 8H25q-7 0-7-8V25q0-8 7-8Z', blue, 2, '#173543de')
    shape(context, 'M24 36h12l8-12 14 23 14-23 14 23 14-23 9 12h14', running ? '#b9f0ff' : '#85bdcb', 3)
    shape(context, 'M29 21h86m-83 30h78', '#578790')
    shape(context, 'M139 53q-7 7-7 11a7 6 0 1 0 14 0q0-4-7-11Z', '#80ccdf', 1.25, running ? '#7bc4eb' : '#2c5e70')
  } else if (device === 'furnace') {
    shape(context, 'M33 63v5m86-5v5M115 21V6h14v22', edge, 2, '#31424b')
    shape(context, 'M27 27l11-12h71l16 12v35H27Z', brass, 2, '#3a3637')
    shape(context, 'M27 29h98M27 56h98M34 36h10m64 0h10m-89 12h15m64 0h15', '#856e5c')
    shape(context, 'M46 55V39q0-9 9-9h40q9 0 9 9v16Z', '#ba885d', 2, running ? '#743f37' : '#17252d')
    shape(context, 'M60 50q-9-8 2-15-1 7 4 5l8-10q7 9 7 15l8-7q5 8 0 12', running ? '#ffbe7e' : '#90735c', 2.5)
  } else if (device === 'pump') {
    shape(context, 'M4 40h40m62 0h40', blue, 5)
    shape(context, 'M75 11a29 29 0 1 1 0 58a29 29 0 1 1 0-58Z', outline, 2, '#263c48')
    shape(context, 'M60 31l27 9-27 9Z', blue, 2, running ? blue : '#305b60')
  } else if (device === 'valve') {
    shape(context, 'M4 40h40m62 0h40', blue, 5)
    shape(context, 'M44 23l62 34V23L44 57Z', outline, 2, '#263c48')
    shape(context, 'M75 40V13m-19 0h38', brass, 3)
  } else {
    shape(context, 'M21 26h102l17 15-18 17H29L11 41Z', edge, 2, '#30444e')
    shape(context, 'M23 28h95l12 11-14 12H34L20 39Z', outline, 2, '#192c35')
    shape(context, 'M35 34h74l8 6-9 6H39l-8-6Z', '#b48b72', 1.5, '#2f3940')
    shape(context, 'M45 59v8m60-8v8M7 58h135', '#7998a1', 2)
  }
}

export function createApparatusRenderer(canvas: HTMLCanvasElement, world: World, apparatus: Apparatus,
  connected: boolean, condenser?: { x: number; y: number }) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const separator = apparatus === 'separator'
  return () => {
    context.setTransform(2, 0, 0, 2, 0, 0)
    context.clearRect(0, 0, apparatusSize.width, apparatusSize.height)
    context.lineJoin = 'round'
    context.lineCap = 'round'
    shape(context, 'M44 230h512m-494 5h476', '#526977', 1.25)
    if (separator) {
      shape(context, 'M163 79h38v31l101 46v53q0 13-14 13H72q-14 0-14-13v-48l105-51Z', edge, 2, '#21414b77')
      shape(context, 'M161 80h42m-130 86v39q0 9 12 9m194-36h14m-14 13h14m-14 13h14', '#799ca5')
      shape(context, 'M320 140h236l-13 69q-3 13-16 13H349q-13 0-16-13Z', edge, 2, '#16394e8c')
      shape(context, 'M317 140h242m-221 16 10 47m168-41h21m-21 15h19m-19 15h16', '#779aa9')
      if (connected && condenser) {
        const x = condenser.x * 6
        const y = condenser.y * 2.7
        shape(context, `M182 79V60q0-12 12-12H${x - 96}q15 0 15 15V${y}h3`, blue, 4)
        shape(context, 'M260 42l7 6-7 6m20-12 7 6-7 6', blue, 1.5)
      }
    } else {
      shape(context, 'M60 165h204l-12 49H72Zm280 0h204l-12 49H352Z', edge, 2, '#253b4780')
      shape(context, 'M67 203h189m91 0h189M91 214v16m140-16v16m140-16v16m140-16v16', '#869096', 1.5)
      if (connected) shape(context, 'M243 139h108m-9-7 9 7-9 7', brass, 2)
    }
    const scaleX = apparatusSize.width / world.width
    const scaleY = (separator ? 152 : 119) / world.height
    const top = separator ? 72 : 109
    for (let index = 0; index < world.data.length; index++) {
      const material = world.data[index]
      if (material === M.Air || material === M.Wall || material === M.Glass) continue
      const x = index % world.width
      const y = Math.floor(index / world.width)
      if (material === M.Stone && y !== 36) continue
      if (material === M.Saltwater) context.fillStyle = '#70d8bd'
      else if (material === M.Water) context.fillStyle = '#7ecaf0'
      else if (material === M.Steam) context.fillStyle = '#aadcdf93'
      else if (material === M.Salt) context.fillStyle = '#efe0ef'
      else if (material === M.Copper) context.fillStyle = world.temperatures[index]! >= copperMeltingPoint ? '#ffb16f' : '#d09b75'
      else context.fillStyle = world.temperatures[index]! > 500 ? '#f09a6d' : '#9fa6a0'
      context.fillRect(x * scaleX, top + y * scaleY, scaleX + 0.2, scaleY + 0.2)
    }
  }
}

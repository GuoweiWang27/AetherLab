import { MaterialId as M } from '../engine/materials'
import { World } from '../engine/world'

export const oreCount = 20
export const castingGoal = 16
const stepTemperature = 90
const refiningTemperature = 780
const coolingTemperature = 48
const oreY = 36
const moldY = 36
const oreX = 14
const moldX = 63

export function buildSmelter() {
  const world = new World(96, 42)
  world.stroke({ x: 0, y: 41 }, { x: 95, y: 41 }, 1, M.Wall)
  for (const x of [9, 39, 57, 87]) world.stroke({ x, y: 18 }, { x, y: 39 }, 1, M.Glass)
  world.stroke({ x: 10, y: 39 }, { x: 38, y: 39 }, 1, M.Stone)
  world.stroke({ x: 58, y: 39 }, { x: 86, y: 39 }, 1, M.Glass)
  for (let i = 0; i < oreCount; i++) world.stroke({ x: oreX + i, y: oreY }, { x: oreX + i, y: oreY }, 0, M.Stone)
  // Bed and ore are supported by the base, with no space below the sample.
  world.stroke({ x: 10, y: 37 }, { x: 38, y: 37 }, 0, M.Wall)
  world.stroke({ x: 58, y: 37 }, { x: 86, y: 37 }, 0, M.Wall)
  return world
}

export function stepSmelter(world: World, furnace: boolean, mold: boolean) {
  for (let i = 0; i < oreCount; i++) {
    const source = oreX + i
    const target = moldX + i
    if (world.read(source, oreY) === M.Stone && furnace) {
      const heat = world.readTemperature(source, oreY)!
      world.setTemperature(source, oreY, heat + stepTemperature)
      if (heat >= refiningTemperature && mold && world.read(target, moldY) === M.Air) {
        world.placeCell(target, moldY, { material: M.Copper, temperature: heat, lifetime: 0, salt: 0 })
        world.set(source, oreY, M.Air)
      }
    } else if (world.read(target, moldY) === M.Copper && mold) {
      const heat = world.readTemperature(target, moldY)!
      world.setTemperature(target, moldY, Math.max(24, heat - 55))
    }
  }
  world.step()
}

export function smelterOutput(world: World) {
  let maximum = 20
  let formed = 0
  let cooled = 0
  for (let i = 0; i < oreCount; i++) {
    maximum = Math.max(maximum, world.readTemperature(oreX + i, oreY)!)
    if (world.read(moldX + i, moldY) !== M.Copper) continue
    formed++
    if (world.readTemperature(moldX + i, moldY)! <= coolingTemperature) cooled++
  }
  return { maximum, formed, cooled, ready: cooled >= castingGoal }
}

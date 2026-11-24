import { MaterialId as M } from '../engine/materials'
import { World } from '../engine/world'

export const outputGoal = 16
const separator = 49

export function buildSeparator() {
  const world = new World(96, 52)
  world.stroke({ x: 0, y: 51 }, { x: 95, y: 51 }, 2, M.Wall)
  for (const x of [9, separator, 87]) {
    world.stroke({ x, y: 13 }, { x, y: 49 }, 1, M.Glass)
  }
  for (let x = 14; x <= 44; x++) world.set(x, 48, M.Saltwater)
  return world
}

export function stepSeparator(world: World, heater: boolean, condenser: boolean) {
  let intake = 55
  for (let y = 13; y < 50; y++) {
    for (let x = 11; x < separator - 1; x++) {
      const cell = world.read(x, y)
      if (cell === M.Saltwater && heater) world.setTemperature(x, y, 145)
      if (cell !== M.Steam || !condenser || intake > 81) continue
      // The fitted pipe transfers existing vapor to the condenser inlet.
      while (intake <= 81 && world.read(intake, 17) !== M.Air) intake++
      if (intake <= 81) {
        const steam = world.cellState(x, y)!
        world.placeCell(intake++, 17, steam)
        world.set(x, y, M.Air)
      }
    }
  }
  if (condenser) {
    for (let y = 13; y < 50; y++) {
      for (let x = separator + 2; x < 86; x++) {
        if (world.read(x, y) === M.Steam) world.setTemperature(x, y, 36)
      }
    }
  }
  world.step()
}

export function separatorOutput(world: World) {
  let fresh = 0
  let salt = 0
  for (let y = world.height - 7; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const cell = world.read(x, y)
      if (x > separator && cell === M.Water) fresh++
      if (x < separator && cell === M.Salt) salt++
    }
  }
  return { fresh, salt, ready: fresh >= outputGoal && salt >= outputGoal }
}

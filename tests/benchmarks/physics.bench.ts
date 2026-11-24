import { log } from 'node:console'
import { test } from 'vitest'
import { MaterialId } from '../../src/engine/materials'
import { World } from '../../src/engine/world'

const world = new World()
world.stroke({ x: 60, y: 55 }, { x: 60, y: 246 }, 2, MaterialId.Wall)
world.stroke({ x: 451, y: 55 }, { x: 451, y: 246 }, 2, MaterialId.Wall)
world.stroke({ x: 60, y: 246 }, { x: 451, y: 246 }, 2, MaterialId.Wall)

for (let y = 105; y < 158; y++) {
  for (let x = 97; x < 416; x++) world.set(x, y, MaterialId.Water)
}
for (let y = 20; y < 91; y++) {
  for (let x = 135; x < 368; x++) {
    if ((x + y) % 3 === 0) world.set(x, y, MaterialId.Sand)
  }
}

test('fixed grid step', async ({ bench }) => {
  const scene = `${world.width}×${world.height}, ${world.count} occupied cells`
  const result = await bench(scene, () => {
    world.step()
  }).run()
  log(`${scene}: ${result.latency.mean.toFixed(3)} ms/step mean, ${result.latency.p99.toFixed(3)} ms p99`)
})

test('burning grid step', async ({ bench }) => {
  const fireWorld = new World()
  for (let y = 115; y <= 221; y += 14) {
    fireWorld.stroke({ x: 80, y }, { x: 430, y }, 4, MaterialId.Wood)
    fireWorld.stroke({ x: 80, y: y - 5 }, { x: 430, y: y - 5 }, 1, MaterialId.Fire)
  }
  const scene = `combustion ${fireWorld.width}×${fireWorld.height}, ${fireWorld.count} initial occupied cells`
  const result = await bench(scene, () => fireWorld.step()).run()
  log(`${scene}: ${result.latency.mean.toFixed(3)} ms/step mean, ${result.latency.p99.toFixed(3)} ms p99`)
})

test('thermal grid step', async ({ bench }) => {
  const thermalWorld = new World()
  thermalWorld.stroke({ x: 31, y: 282 }, { x: 478, y: 282 }, 6, MaterialId.Glass)
  thermalWorld.stroke({ x: 62, y: 214 }, { x: 185, y: 214 }, 23, MaterialId.Lava)
  thermalWorld.stroke({ x: 221, y: 214 }, { x: 343, y: 214 }, 23, MaterialId.Ice)
  thermalWorld.stroke({ x: 104, y: 150 }, { x: 447, y: 150 }, 18, MaterialId.Water)
  thermalWorld.heatStroke({ x: 305, y: 150 }, { x: 420, y: 150 }, 22, 150)
  const scene = `thermal ${thermalWorld.width}×${thermalWorld.height}, ${thermalWorld.count} initial occupied cells`
  const result = await bench(scene, () => thermalWorld.step()).run()
  log(`${scene}: ${result.latency.mean.toFixed(3)} ms/step mean, ${result.latency.p99.toFixed(3)} ms p99`)
})

test('chemistry grid step', async ({ bench }) => {
  const chemistryWorld = new World()
  chemistryWorld.stroke({ x: 90, y: 282 }, { x: 425, y: 282 }, 6, MaterialId.Glass)
  chemistryWorld.stroke({ x: 92, y: 252 }, { x: 423, y: 252 }, 10, MaterialId.Catalyst)
  chemistryWorld.stroke({ x: 108, y: 224 }, { x: 404, y: 224 }, 20, MaterialId.Water)
  chemistryWorld.stroke({ x: 128, y: 188 }, { x: 383, y: 188 }, 18, MaterialId.Salt)
  chemistryWorld.heatStroke({ x: 274, y: 225 }, { x: 398, y: 225 }, 23, 52)
  const scene = `chemistry ${chemistryWorld.width}×${chemistryWorld.height}, ${chemistryWorld.count} initial occupied cells`
  const result = await bench(scene, () => chemistryWorld.step()).run()
  log(`${scene}: ${result.latency.mean.toFixed(3)} ms/step mean, ${result.latency.p99.toFixed(3)} ms p99`)
})

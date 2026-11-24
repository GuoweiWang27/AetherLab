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

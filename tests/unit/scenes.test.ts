import { describe, expect, it } from 'vitest'
import { MaterialId as M } from '../../src/engine/materials'
import { World } from '../../src/engine/world'
import { decodeScene, encodeScene } from '../../src/storage/scenes'
import type { Scene } from '../../src/storage/scenes'
import { copyRegion, EditHistory, historyLimit, pasteRegion, regionBetween } from '../../src/workbench/editing'
import { sampleWorld } from '../../src/workbench/experiments'

function fixture(world = new World()) {
  world.stroke({ x: 15, y: 287 }, { x: 64, y: 287 }, 2, M.Glass)
  world.stroke({ x: 23, y: 277 }, { x: 52, y: 277 }, 7, M.Water)
  world.stroke({ x: 28, y: 270 }, { x: 36, y: 270 }, 2, M.Salt)
  world.set(50, 270, M.Saltwater)
  world.set(60, 269, M.Fire)
  world.setTemperature(48, 273, 140)
  world.stirStroke({ x: 28, y: 275 }, { x: 40, y: 275 }, 8)
  for (let tick = 0; tick < 8; tick++) world.step()
  const scene: Scene = {
    name: '盐水与燃烧', notes: '测试备注', created: '2026-11-24T00:00:00.000Z', updated: '2026-11-24T00:10:00.000Z',
    settings: { speed: 2, view: 'reaction', running: true },
    samples: [sampleWorld(world)], world: world.snapshot(),
  }
  return { scene, world }
}

describe('scene snapshots', () => {
  it('round-trips the full state and reproduces subsequent simulation steps', () => {
    const { scene, world } = fixture()
    expect(scene.world.activity.total).toBeGreaterThan(0)
    expect(scene.world.stirredUntil.some((tick) => tick > scene.world.tick)).toBe(true)
    expect(scene.world.salt.some((mass) => mass > 0 && mass < 1024)).toBe(true)
    const decoded = decodeScene(encodeScene(scene))
    expect(decoded).toEqual(scene)

    const restored = new World(512, 288, 27)
    restored.restore(decoded.world)
    expect(restored.snapshot()).toEqual(world.snapshot())
    expect(restored.count).toBe(world.count)
    for (let tick = 0; tick < 12; tick++) {
      world.step()
      restored.step()
    }
    expect(restored.snapshot()).toEqual(world.snapshot())
  })

  it('rejects malformed, unsupported, duplicated, and invalid material or thermal data', () => {
    const { scene } = fixture()
    const text = encodeScene(scene)
    expect(() => decodeScene('{')).toThrow()
    const changes = [
      '{ "version": 2 }',
      '{ "grid": [[0, 255, 20, 0, 0, 0, 0, 0]] }',
      '{ "grid": [[147456, 0, 20, 0, 0, 0, 0, 0]] }',
      '{ "grid": [[0, 0, 1600, 0, 0, 0, 0, 0]] }',
      '{ "grid": [[0, 0, 20, 0, 0, 0, 0, 0], [0, 0, 20, 0, 0, 0, 0, 0]] }',
      '{ "eventTotal": 0 }',
    ]
    for (const change of changes) {
      expect(() => decodeScene(JSON.stringify({ ...JSON.parse(text), ...JSON.parse(change) }))).toThrow(/场景数据损坏/)
    }
  })
})

describe('area edits', () => {
  it('copies heat, transient lifetimes and salt, clips the paste, and overwrites with air', () => {
    const world = new World(8, 8)
    world.placeCell(2, 3, { material: M.Saltwater, temperature: 63.5, lifetime: 0, salt: 342 })
    world.set(3, 3, M.Fire)
    world.set(4, 3, M.Stone)
    const area = regionBetween({ x: 4, y: 4 }, { x: 2, y: 3 })
    const clipboard = copyRegion(world, area)
    world.set(6, 7, M.Stone)
    pasteRegion(world, { x: 6, y: 6 }, clipboard)
    expect(world.cellState(6, 6)).toEqual(world.cellState(2, 3))
    expect(world.cellState(7, 6)).toEqual(world.cellState(3, 3))
    expect(world.read(6, 7)).toBe(M.Air)
    expect(world.read(0, 7)).toBe(M.Air)
  })

  it('bounds undo history, restores edits in both directions, and drops obsolete redo states', () => {
    const world = new World(12, 12)
    const history = new EditHistory()
    for (let x = 0; x <= historyLimit; x++) {
      history.remember(world.snapshot())
      world.set(x, 11, M.Stone)
    }
    for (let index = 0; index < historyLimit; index++) history.undo(world)
    expect(world.count).toBe(1)
    expect(history.canUndo).toBe(false)
    history.redo(world)
    expect(world.count).toBe(2)
    expect(history.canRedo).toBe(true)
    history.remember(world.snapshot())
    expect(history.canRedo).toBe(false)
  })
})

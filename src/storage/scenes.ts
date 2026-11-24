import { MaterialId, materialRules } from '../engine/materials'
import type { MaterialId as MaterialCode } from '../engine/materials'
import { reactionHistoryLimit } from '../engine/reactionActivity'
import type { ReactionEvent } from '../engine/reactionActivity'
import { reactionCatalog, reactionCodes } from '../engine/reactionCatalog'
import { saltCapacity } from '../engine/solution'
import { stirringDuration } from '../engine/stirring'
import { ambientTemperature, maximumTemperature, minimumTemperature } from '../engine/thermal'
import { worldSize } from '../engine/world'
import type { WorldSnapshot } from '../engine/world'
import { simulationSpeeds } from '../engine/clock'
import type { SimulationSpeed } from '../engine/clock'
import type { ViewMode } from '../rendering/worldRenderer'
import packageInfo from '../../package.json' with { type: 'json' }
import { sampleLimit } from '../workbench/experiments'
import type { ExperimentSample } from '../workbench/experiments'

export const maxSceneBytes = 16 * 1024 * 1024
export type Scene = {
  name: string
  notes: string
  created: string
  updated: string
  settings: { speed: SimulationSpeed; view: ViewMode; running: boolean }
  world: WorldSnapshot
  samples: ExperimentSample[]
}

const format = 'aetherlab-scene'
const version = 1
const uint32 = 0xffffffff
const highestReactionCode = Math.max(...Object.values(reactionCodes))

export function encodeScene(scene: Scene): string {
  const { world, ...metadata } = scene
  const { cells, temperatures, lives, salt, stirredUntil, activity, ...state } = world
  const grid: number[][] = []
  for (let index = 0; index < cells.length; index++) {
    const material = cells[index]!
    const temperature = temperatures[index]!
    const lifetime = lives[index]!
    const mass = salt[index]!
    const stirring = stirredUntil[index]!
    const mark = activity.marks[index]!
    if (material || temperature !== ambientTemperature || lifetime || mass || stirring || mark) {
      grid.push([index, material, temperature, lifetime, mass, stirring, mark, activity.codes[index]!])
    }
  }
  return JSON.stringify({ format, version, appVersion: packageInfo.version, ...metadata, state, grid, events: activity.events, eventTotal: activity.total })
}

function assert(condition: unknown): asserts condition {
  if (!condition) throw new Error('场景数据损坏或格式不受支持。')
}
function object(value: unknown): Record<string, unknown> {
  assert(value && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}
function temperature(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimumTemperature && value <= maximumTemperature
}
function date(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 32 && Number.isFinite(Date.parse(value))
}

export function decodeScene(text: string): Scene {
  if (text.length > maxSceneBytes) throw new Error('场景文件超过大小限制。')
  const raw = object(JSON.parse(text) as unknown)
  assert(raw.format === format && raw.version === version)
  assert(typeof raw.appVersion === 'string' && raw.appVersion.length <= 64)
  assert(typeof raw.name === 'string' && raw.name.trim().length > 0 && raw.name.length <= 80)
  assert(typeof raw.notes === 'string' && raw.notes.length <= 4000 && date(raw.created) && date(raw.updated))
  const settings = object(raw.settings)
  const speed = simulationSpeeds.find((candidate) => candidate === settings.speed)
  const { view, running } = settings
  assert(speed && (view === 'material' || view === 'thermal' || view === 'reaction') && typeof running === 'boolean')
  const state = object(raw.state)
  const { width, height, seed, randomState, tick, gravityDirty, looseSupport, pendingPhase, stirringPhase } = state
  assert(width === worldSize.width && height === worldSize.height)
  assert(integer(seed, 1, uint32) && integer(randomState, -0x80000000, uint32) && randomState !== 0)
  assert(integer(tick, 0, uint32 - stirringDuration - 1) && integer(stirringPhase, 0, 7))
  assert(typeof gravityDirty === 'boolean' && typeof looseSupport === 'boolean' && typeof pendingPhase === 'boolean')

  const length = width * height
  const cells = new Uint8Array(length)
  const temperatures = new Float32Array(length).fill(ambientTemperature)
  const lives = new Uint8Array(length)
  const salt = new Uint16Array(length)
  const stirredUntil = new Uint32Array(length)
  const marks = new Uint32Array(length)
  const codes = new Uint8Array(length)
  const total = raw.eventTotal
  assert(integer(total, 0, Number.MAX_SAFE_INTEGER))
  assert(Array.isArray(raw.grid) && raw.grid.length <= length)
  let previous = -1
  for (const entry of raw.grid) {
    assert(Array.isArray(entry) && entry.length === 8)
    const values: unknown[] = entry
    const [index, material, temp, life, mass, stir, mark, code] = values
    assert(integer(index, previous + 1, length - 1) && integer(material, 0, 255) && Object.hasOwn(materialRules, material))
    assert(temperature(temp) && integer(life, 0, 255) && integer(mass, 0, saltCapacity))
    const rule = materialRules[material as MaterialCode]
    assert(rule.transient ? life > 0 && life <= rule.transient.ticks + rule.transient.jitter : life === 0 || Boolean(rule.fuel && life <= rule.fuel.ticks))
    assert(material === MaterialId.Salt || material === MaterialId.Saltwater ? mass > 0 : mass === 0)
    assert(integer(stir, 0, tick + stirringDuration) && integer(mark, 0, tick + 1) &&
      integer(code, 0, highestReactionCode) && Boolean(mark) === Boolean(code) && (total > 0 || mark === 0))
    cells[index] = material
    temperatures[index] = temp
    lives[index] = life
    salt[index] = mass
    stirredUntil[index] = stir
    marks[index] = mark
    codes[index] = code
    previous = index
  }
  assert(Array.isArray(raw.events) && raw.events.length === Math.min(total, reactionHistoryLimit))
  let latestAllowedTick = tick
  const events: ReactionEvent[] = raw.events.map((item: unknown, offset) => {
    const event = object(item)
    assert(event.sequence === total - offset && typeof event.id === 'string' && Object.hasOwn(reactionCatalog, event.id))
    assert(integer(event.tick, 0, latestAllowedTick) && integer(event.x, 0, width - 1) && integer(event.y, 0, height - 1))
    latestAllowedTick = event.tick
    assert(temperature(event.temperature) && typeof event.catalyzed === 'boolean' && typeof event.stirred === 'boolean')
    return { sequence: total - offset, id: event.id as ReactionEvent['id'], tick: event.tick, x: event.x, y: event.y, temperature: event.temperature, catalyzed: event.catalyzed, stirred: event.stirred }
  })
  assert(Array.isArray(raw.samples) && raw.samples.length <= sampleLimit)
  const samples: ExperimentSample[] = raw.samples.map((item: unknown) => {
    const record = object(item)
    assert(integer(record.tick, 0, uint32) && integer(record.count, 0, length))
    assert(temperature(record.temperature) && integer(record.reactions, 0, Number.MAX_SAFE_INTEGER))
    return { tick: record.tick, count: record.count, temperature: record.temperature, reactions: record.reactions }
  })
  return {
    name: raw.name, notes: raw.notes, created: raw.created, updated: raw.updated, settings: { speed, view, running }, samples,
    world: { width, height, seed, randomState, tick, gravityDirty, looseSupport, pendingPhase, stirringPhase, cells, temperatures, lives, salt, stirredUntil, activity: { total, events, marks, codes } },
  }
}

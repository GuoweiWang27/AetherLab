import { solveCircuit } from '../engine/circuit'
import type { Wire } from '../engine/circuit'
import { mapWidth } from './progress'
import { explorationKeys } from './explorationStorage'

export const parts = {
  battery: { name: '电池', terminals: ['正极', '负极'] },
  switch: { name: '开关', terminals: ['左端', '右端'] },
  lamp: { name: '检修灯', terminals: ['左端', '右端'] },
  copper: { name: '铜块', terminals: ['左端', '右端'] },
  glass: { name: '玻璃块', terminals: ['左端', '右端'] },
  heater: { name: '电阻加热器', terminals: ['左端', '右端'] },
  feeder: { name: '送料器', terminals: ['左端', '右端'] },
  collector: { name: '回收器', terminals: ['左端', '右端'] },
  waterPump: { name: '水泵电机', terminals: ['左端', '右端'] },
  charger: { name: '核心充能器', terminals: ['左端', '右端'] },
  busSource: { name: '12V母线', terminals: ['正极', '负极'] },
  furnaceCtrl: { name: '主炉温控', terminals: ['左端', '右端'] },
  coolingFan: { name: '冷却风机', terminals: ['左端', '右端'] },
  resistor: { name: '限流电阻', terminals: ['左端', '右端'] },
} as const
export type Part = keyof typeof parts
export const partIds = Object.keys(parts) as Part[]
export const terminal = (part: Part, side: number) => `${part}:${side}`
export const terminalIds = partIds.flatMap((part) => [terminal(part, 0), terminal(part, 1)])
export const terminalName = (id: string) => {
  const [part, side] = id.split(':') as [Part, '0' | '1']
  return parts[part].name + parts[part].terminals[Number(side)]
}
export interface Position { x: number; y: number }
export interface Wiring {
  layout: Partial<Record<Part, Position>>
  wires: Wire[]
  closed: boolean
  trip: number | null
}
export interface RuinsSave {
  active: boolean
  x: number
  opened: boolean
  wiring: Wiring
  heating?: Wiring
  regulated?: boolean
  transport?: Wiring
  sorted?: boolean
  water?: Wiring
  supplied?: boolean
}
const key = explorationKeys.ruins
export const newRuins: RuinsSave = { active: false, x: 72, opened: false, wiring: { layout: {}, wires: [], closed: false, trip: null } }
let session = newRuins

export function readRuins(): RuinsSave {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as RuinsSave | null
    if (!raw || typeof raw.active !== 'boolean' || typeof raw.opened !== 'boolean' ||
      !Number.isFinite(raw.x) || raw.x < 12 || raw.x > mapWidth - 12) return newRuins
    const wiring = readWiring(raw.wiring)
    if (!wiring) return newRuins
    return { active: raw.active, x: raw.x, opened: raw.opened, wiring,
      heating: readWiring(raw.heating), regulated: raw.opened && raw.regulated === true,
      transport: readWiring(raw.transport), sorted: raw.opened && raw.regulated === true && raw.sorted === true,
      water: readWiring(raw.water), supplied: raw.opened && raw.regulated === true && raw.sorted === true && raw.supplied === true }
  } catch {
    return session
  }
}

export function readWiring(wiring: Wiring | undefined, maxTrip = 6): Wiring | undefined {
  if (!wiring?.layout || typeof wiring.layout !== 'object' || Array.isArray(wiring.layout) ||
    typeof wiring.closed !== 'boolean' || !Array.isArray(wiring.wires) ||
    wiring.wires.length > terminalIds.length * (terminalIds.length - 1) / 2 ||
    !(wiring.trip === null || Number.isFinite(wiring.trip) && wiring.trip > 0.8 && wiring.trip <= maxTrip)) return
  const layout: Wiring['layout'] = {}
  for (const id of partIds) {
    const point = wiring.layout[id]
    if (!point) continue
    if (!Number.isFinite(point.x) || point.x < 12 || point.x > 88 || !Number.isFinite(point.y) || point.y < 14 || point.y > 86) return
    layout[id] = point
  }
  const valid = new Set(partIds.filter((id) => layout[id]).flatMap((id) => [terminal(id, 0), terminal(id, 1)]))
  if (wiring.wires.some((wire) => !Array.isArray(wire) || wire.length !== 2 ||
    wire[0] === wire[1] || !valid.has(wire[0]) || !valid.has(wire[1]))) return
  if (new Set(wiring.wires.map(([a, b]) => a < b ? `${a}-${b}` : `${b}-${a}`)).size !== wiring.wires.length) return
  return maxTrip > 6 ? protectDistribution({ ...wiring, layout }) : protect({ ...wiring, layout })
}

export function saveRuins(value: RuinsSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep this session playable. */ }
}

export function measure(wiring: Wiring, enabled = wiring.trip === null, loadOn = true) {
  const wires = [...wiring.wires]
  if (wiring.layout.copper) wires.push(['copper:0', 'copper:1'])
  if (wiring.layout.switch && wiring.closed) wires.push(['switch:0', 'switch:1'])
  const [lamp, heater, feeder, collector, pump, charger, source] = solveCircuit(terminalIds, wires, [
    { a: 'lamp:0', b: 'lamp:1', ohms: 11 },
    { a: 'heater:0', b: loadOn ? 'heater:1' : 'heater:0', ohms: 15 },
    { a: 'feeder:0', b: loadOn ? 'feeder:1' : 'feeder:0', ohms: 24 },
    { a: 'collector:0', b: 'collector:1', ohms: 24 },
    { a: 'waterPump:0', b: loadOn ? 'waterPump:1' : 'waterPump:0', ohms: 24 },
    { a: 'charger:0', b: loadOn ? 'charger:1' : 'charger:0', ohms: 12 },
    ...(enabled && wiring.layout.battery ? [{ a: 'battery:0', b: 'battery:1', ohms: 1, emf: 6 }] : []),
  ])
  return {
    voltage: source?.volts ?? 0, current: Math.abs(source?.amps ?? 0), power: lamp?.watts ?? 0,
    heaterPower: heater?.watts ?? 0, feederPower: feeder?.watts ?? 0, collectorPower: collector?.watts ?? 0,
    pumpPower: pump?.watts ?? 0, chargerPower: charger?.watts ?? 0,
  }
}

export function protect(wiring: Wiring) {
  const current = measure(wiring).current
  return wiring.trip === null && current > 0.8 ? { ...wiring, trip: current } : wiring
}

export const distributionFuseLimit = 2.5

export function measureDistribution(wiring: Wiring, enabled = wiring.trip === null) {
  const wires = [...wiring.wires]
  if (wiring.layout.copper) wires.push(['copper:0', 'copper:1'])
  if (wiring.layout.switch && wiring.closed) wires.push(['switch:0', 'switch:1'])
  const [furnaceCtrl, coolingFan, resistor, source] = solveCircuit(terminalIds, wires, [
    { a: 'furnaceCtrl:0', b: 'furnaceCtrl:1', ohms: 6 },
    { a: 'coolingFan:0', b: 'coolingFan:1', ohms: 6 },
    { a: 'resistor:0', b: 'resistor:1', ohms: 2 },
    ...(enabled && wiring.layout.busSource ? [{ a: 'busSource:0', b: 'busSource:1', ohms: 1, emf: 12 }] : []),
  ])
  return {
    voltage: source?.volts ?? 0,
    current: Math.abs(source?.amps ?? 0),
    furnacePower: furnaceCtrl?.watts ?? 0,
    fanPower: coolingFan?.watts ?? 0,
    resistorPower: resistor?.watts ?? 0,
  }
}

export function protectDistribution(wiring: Wiring) {
  const current = measureDistribution(wiring).current
  return wiring.trip === null && current > distributionFuseLimit ? { ...wiring, trip: current } : wiring
}

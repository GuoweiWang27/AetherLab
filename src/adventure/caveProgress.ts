import { mapWidth } from './progress'
import { explorationKeys } from './explorationStorage'

export const cavePlaces = {
  exit: { x: 61, y: 95, name: '洞口石阶' },
  ore: { x: 170, y: 107, name: '铜矿脉' },
  coal: { x: 281, y: 120, name: '煤层' },
  forge: { x: 389, y: 99, name: '旧熔炼台' },
  gate: { x: 510, y: 96, name: '矿车轨道' },
} as const

export type CavePlace = keyof typeof cavePlaces
const caveStages = ['ore', 'coal', 'smelt', 'repair', 'done'] as const
export type CaveStage = typeof caveStages[number]
export const caveObjectives: Record<CaveStage, { title: string; hint: string; target: CavePlace | null }> = {
  ore: { title: '找到洞里的第一处铜矿', hint: '沿石阶向右走，观察带青绿色斑纹的岩壁。', target: 'ore' },
  coal: { title: '收集熔炼用的煤', hint: '经过矿柱后，在黑色煤层取一份燃料。', target: 'coal' },
  smelt: { title: '把分拣出的原生铜铸成铜件', hint: '去旧熔炼台，配置设备并观察铜的相变。', target: 'forge' },
  repair: { title: '用铜件修复轨道拉杆', hint: '把冷却好的铜件带给矿车轨道旁的机构。', target: 'gate' },
  done: { title: '铜矿洞穴已完成', hint: '拉杆已修好，通向遗迹的矿车轨道已开放。', target: null },
}

export function nearbyCavePlace(x: number): CavePlace | undefined {
  return (Object.keys(cavePlaces) as CavePlace[]).find((place) => Math.abs(cavePlaces[place].x - x) <= 25)
}

export function caveAction(stage: CaveStage, place?: CavePlace): { label: string; next?: CaveStage } | undefined {
  if (place === 'exit') return { label: '返回河谷' }
  if (place === 'ore') return stage === 'ore' ? { label: '采集铜矿', next: 'coal' } : { label: '观察铜矿脉' }
  if (place === 'coal') return stage === 'coal' ? { label: '采集煤', next: 'smelt' } : { label: '观察煤层' }
  if (place === 'forge') return { label: stage === 'smelt' ? '打开旧熔炼台' : '查看熔炼台' }
  if (place === 'gate') return stage === 'repair' ? { label: '装上铜件', next: 'done' } : { label: stage === 'done' ? '进入遗迹' : '检查矿车轨道' }
}

export interface CaveSave { active: boolean; stage: CaveStage; x: number }
const key = explorationKeys.cave
const initial: CaveSave = { active: false, stage: 'ore', x: 64 }
let session = initial

export function readCave(): CaveSave {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (data && typeof data === 'object') {
      const { active, stage, x } = data as Partial<CaveSave>
      if (typeof active === 'boolean' && stage && caveStages.includes(stage) && typeof x === 'number' && Number.isFinite(x) && x >= 12 && x <= mapWidth - 12) return { active, stage, x }
    }
  } catch {
    return session
  }
  return initial
}

export function saveCave(value: CaveSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Retain progress for this session. */ }
}

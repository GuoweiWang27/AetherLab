import { explorationKeys } from './explorationStorage'

export const places = {
  station: { x: 99, name: '河谷实验站' },
  pool: { x: 318, name: '盐水洼' },
  cave: { x: 499, name: '洞穴入口' },
} as const

export type Place = keyof typeof places
export const mapWidth = 576
export const mapHeight = 232
export const stages = ['survey', 'collect', 'process', 'deliver', 'cave', 'complete'] as const
export type Stage = typeof stages[number]
export const objectives: Record<Stage, { title: string; hint: string }> = {
  survey: { title: '查看失去供水的实验站', hint: '走到实验站门前，检查供水终端。' },
  collect: { title: '去东边的盐水洼采集样本', hint: '沿河床向右走，在浅绿色水面旁采样。' },
  process: { title: '回实验站分离盐水', hint: '装好加热器和冷凝器，收集淡水和盐。' },
  deliver: { title: '把淡水接入供水终端', hint: '在实验站交付淡水，盐可以留作后续材料。' },
  cave: { title: '沿河床前往洞穴', hint: '向东走，使用恢复供电的洞穴入口。' },
  complete: { title: '河谷序章已完成', hint: '实验站供水已恢复，洞穴入口已打开。' },
}

export function nearbyPlace(x: number): Place | undefined {
  const ids = Object.keys(places) as Place[]
  return ids.find((id) => Math.abs(places[id].x - x) <= 26)
}

export function fieldAction(stage: Stage, place: Place | undefined): { label: string; next?: Stage } | undefined {
  if (!place) return undefined
  if (place === 'station') {
    switch (stage) {
      case 'survey': return { label: '检查供水终端', next: 'collect' }
      case 'collect': return { label: '查看采样线索' }
      case 'process': return { label: '打开分离实验台' }
      case 'deliver': return { label: '接入淡水', next: 'cave' }
      default: return { label: '检查供水状态' }
    }
  }
  if (place === 'pool') return stage === 'collect' ? { label: '采集盐水', next: 'process' } : { label: '观察盐水洼' }
  if (stage === 'cave') return { label: '打开洞穴入口', next: 'complete' }
  return { label: stage === 'complete' ? '进入洞穴' : '查看洞穴入口' }
}

const key = explorationKeys.valley
export interface ValleySave { stage: Stage; x: number }
const start: ValleySave = { stage: 'survey', x: 77 }
let sessionSave = start

export function readValley(): ValleySave {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!data || typeof data !== 'object') return start
    const { stage, x } = data as Partial<ValleySave>
    if (stage && stages.includes(stage) && typeof x === 'number' && Number.isFinite(x) && x >= 12 && x <= mapWidth - 12) return { stage, x }
  } catch {
    return sessionSave
  }
  return start
}

export function saveValley(save: ValleySave) {
  sessionSave = save
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {
    // Browsers that disable local storage can still play for the current session.
  }
}

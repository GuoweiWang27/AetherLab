import { fogCols, fogRows, homeBuildings, repairablePois, worldPois } from './openWorldData'
import type { WorldPoi } from './openWorldData'
import type { OpenWorldSave } from './openWorldState'

export type QuestBranchId = 'home' | 'math' | 'physics' | 'chemistry' | 'ruins'

export interface QuestBranchProgress {
  id: QuestBranchId
  title: string
  direction: string
  color: string
  completed: number
  total: number
  done: boolean
  nextTarget: { name: string; x: number; y: number } | null
}

const branchPoiIds: Record<Exclude<QuestBranchId, 'home'>, readonly string[]> = {
  math: ['m-linear', 'm-wave', 'm-gates', 'm-binary', 'm-graph', 'm-recurrence'],
  physics: ['p-smelter', 'p-anneal', 'p-dist'],
  chemistry: ['c-density', 'c-crystal', 'c-dilution', 'c-catalysis', 'c-titration', 'c-balance'],
  ruins: ['r-light', 'r-heat', 'r-transport', 'r-water', 'r-pulse'],
}

export function computeOpenWorldQuests(save: OpenWorldSave): {
  overallPercent: number
  explorePercent: number
  repairedCount: number
  repairedTotal: number
  branches: QuestBranchProgress[]
} {
  const repairedSet = new Set(save.repaired)
  const poiMap = new Map<string, WorldPoi>(worldPois.map((p) => [p.id, p]))

  function nearestUnrepaired(ids: readonly string[]) {
    let best: { name: string; x: number; y: number; dist: number } | null = null
    for (const id of ids) {
      if (repairedSet.has(id)) continue
      const poi = poiMap.get(id)
      if (!poi) continue
      const dist = Math.hypot(poi.x - save.x, poi.y - save.y)
      if (!best || dist < best.dist) best = { name: poi.name, x: poi.x, y: poi.y, dist }
    }
    return best ? { name: best.name, x: best.x, y: best.y } : null
  }

  const homeDone = save.buildings.length >= homeBuildings.length
  const branches: QuestBranchProgress[] = [
    {
      id: 'home',
      title: '自宅实验室扩建',
      direction: '中央',
      color: '#eac69a',
      completed: save.buildings.length,
      total: homeBuildings.length,
      done: homeDone,
      nextTarget: homeDone ? null : { name: '我的自宅实验室（采集材料并建造）', x: 1200, y: 900 },
    },
    {
      id: 'math',
      title: '星穹数学支线',
      direction: '北',
      color: '#6ee7d8',
      completed: branchPoiIds.math.filter((id) => repairedSet.has(id)).length,
      total: branchPoiIds.math.length,
      done: branchPoiIds.math.every((id) => repairedSet.has(id)),
      nextTarget: nearestUnrepaired(branchPoiIds.math),
    },
    {
      id: 'physics',
      title: '地热物理支线',
      direction: '东',
      color: '#f0a86e',
      completed: branchPoiIds.physics.filter((id) => repairedSet.has(id)).length,
      total: branchPoiIds.physics.length,
      done: branchPoiIds.physics.every((id) => repairedSet.has(id)),
      nextTarget: nearestUnrepaired(branchPoiIds.physics),
    },
    {
      id: 'chemistry',
      title: '湿地化学支线',
      direction: '南',
      color: '#7ed89c',
      completed: branchPoiIds.chemistry.filter((id) => repairedSet.has(id)).length,
      total: branchPoiIds.chemistry.length,
      done: branchPoiIds.chemistry.every((id) => repairedSet.has(id)),
      nextTarget: nearestUnrepaired(branchPoiIds.chemistry),
    },
    {
      id: 'ruins',
      title: '遗迹自动化支线',
      direction: '西',
      color: '#9ab6ea',
      completed: branchPoiIds.ruins.filter((id) => repairedSet.has(id)).length,
      total: branchPoiIds.ruins.length,
      done: branchPoiIds.ruins.every((id) => repairedSet.has(id)),
      nextTarget: nearestUnrepaired(branchPoiIds.ruins),
    },
  ]

  const explorePercent = Math.round((save.explored.length / (fogCols * fogRows)) * 100)
  const repairedCount = save.repaired.length
  const repairedTotal = repairablePois.length
  const totalTasks = repairedTotal + homeBuildings.length
  const doneTasks = repairedCount + save.buildings.length
  const overallPercent = Math.round(((doneTasks / totalTasks) * 0.75 + (explorePercent / 100) * 0.25) * 100)

  return { overallPercent, explorePercent, repairedCount, repairedTotal, branches }
}

export function compassDirection(fromX: number, fromY: number, toX: number, toY: number) {
  const dx = toX - fromX
  const dy = toY - fromY
  const dist = Math.round(Math.hypot(dx, dy) / 10)
  const angle = Math.atan2(dy, dx) * (180 / Math.PI)
  const dir = angle >= -22.5 && angle < 22.5 ? '东'
    : angle >= 22.5 && angle < 67.5 ? '东南'
      : angle >= 67.5 && angle < 112.5 ? '南'
        : angle >= 112.5 && angle < 157.5 ? '西南'
          : angle >= 157.5 || angle < -157.5 ? '西'
            : angle >= -157.5 && angle < -112.5 ? '西北'
              : angle >= -112.5 && angle < -67.5 ? '北'
                : '东北'
  return { dir, dist }
}

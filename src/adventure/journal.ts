import type { CaveSave } from './caveProgress'
import type { CoreSave } from './coreState'
import { isLogicRelayComplete, isObservatoryComplete, isSchedulerComplete, newMathBranch } from './mathState'
import type { MathBranchSave } from './mathState'
import type { ValleySave } from './progress'
import type { RuinsSave } from './ruinsState'
import { computeTechPoints } from './techTree'
import type { TechSave } from './techTree'

export type RegionId = 'valley' | 'cave' | 'ruins' | 'core' | 'observatory' | 'logic' | 'scheduler'
export type BranchId = 'origin' | 'math' | 'physics' | 'chemistry'

export interface ChapterStatus {
  id: RegionId
  branch: BranchId
  kicker: string
  name: string
  summary: string
  unlocked: boolean
  completed: boolean
  mapX: number
  mapY: number
}

export interface AchievementItem {
  id: string
  title: string
  description: string
  unlocked: boolean
}

export interface ChallengeItem {
  id: string
  title: string
  description: string
  completed: boolean
}

export interface ExplorationSummary {
  chapters: ChapterStatus[]
  foundSalt: boolean
  foundCopper: boolean
  foundCircuit: boolean
  foundThermostat: boolean
  foundTransport: boolean
  foundWater: boolean
  foundPulse: boolean
  foundCrystal: boolean
  foundArchive: boolean
  foundLinear: boolean
  foundWave: boolean
  foundLogic: boolean
  foundBinary: boolean
  foundGraph: boolean
  foundRecurrence: boolean
  foundMathNote: boolean
  discoveryCount: number
  discoveryTotal: number
  achievements: AchievementItem[]
  achievementCount: number
  challenges: ChallengeItem[]
  challengeCount: number
  techEarned: number
  techAvailable: number
  techUnlockedCount: number
}

export function summarizeExploration(
  valley: ValleySave,
  cave: CaveSave,
  ruins: RuinsSave,
  core: CoreSave,
  math: MathBranchSave = newMathBranch,
  tech: TechSave = { unlocked: [] },
): ExplorationSummary {
  const foundSalt = valley.stage === 'deliver' || valley.stage === 'cave' || valley.stage === 'complete'
  const valleyDone = valley.stage === 'complete'
  const foundCopper = cave.stage === 'repair' || cave.stage === 'done'
  const caveDone = cave.stage === 'done'
  const foundCircuit = ruins.opened
  const foundThermostat = Boolean(ruins.regulated)
  const foundTransport = Boolean(ruins.sorted)
  const foundWater = Boolean(ruins.supplied)
  const foundCrystal = core.crystal
  const foundPulse = core.charged
  const foundArchive = core.logRead

  const obsDone = isObservatoryComplete(math)
  const logicDone = isLogicRelayComplete(math)
  const schedDone = isSchedulerComplete(math)

  const chapters: ChapterStatus[] = [
    {
      id: 'valley',
      branch: 'origin',
      kicker: '序章 · 自宅起点',
      name: '河谷实验站',
      summary: '采集盐水并完成简单蒸馏，恢复实验站供水与全区枢纽。',
      unlocked: true,
      completed: valleyDone,
      mapX: 90,
      mapY: 140,
    },
    // Branch M: Mathematics & Logic Control
    {
      id: 'observatory',
      branch: 'math',
      kicker: '数学线 M1',
      name: '观测塔校准台',
      summary: '通过一次函数线性校准与正弦谐波叠加，标定河谷观测仪。',
      unlocked: true,
      completed: obsDone,
      mapX: 245,
      mapY: 56,
    },
    {
      id: 'logic',
      branch: 'math',
      kicker: '数学线 M2',
      name: '逻辑中继站',
      summary: '搭建布尔逻辑门真值表与 4 位二进制偶校验编码器。',
      unlocked: obsDone,
      completed: logicDone,
      mapX: 410,
      mapY: 56,
    },
    {
      id: 'scheduler',
      branch: 'math',
      kicker: '数学线 M3',
      name: '递归调度中枢',
      summary: '求解 6 节点带权最短路并调节递推收敛参数至稳态 100。',
      unlocked: logicDone,
      completed: schedDone,
      mapX: 575,
      mapY: 56,
    },
    // Branch P: Physics & Engineering
    {
      id: 'cave',
      branch: 'physics',
      kicker: '物理线 P1',
      name: '铜矿洞穴',
      summary: '采掘铜矿与煤，在熔炼台铸造铜件并修复矿车轨道。',
      unlocked: valleyDone,
      completed: caveDone,
      mapX: 245,
      mapY: 140,
    },
    {
      id: 'ruins',
      branch: 'physics',
      kicker: '物理线 P2',
      name: '遗迹检修间',
      summary: '恢复直流照明、搭建恒温回路、定量回收与自动供水系统。',
      unlocked: valleyDone && caveDone,
      completed: foundWater,
      mapX: 410,
      mapY: 140,
    },
    {
      id: 'core',
      branch: 'physics',
      kicker: '物理线 P3',
      name: '深层能源室',
      summary: '采集催化晶体，利用定时脉冲安全充能并点亮以太核心。',
      unlocked: valleyDone && caveDone && foundWater,
      completed: core.activated,
      mapX: 575,
      mapY: 140,
    },
  ]

  const discoveryFlags = [
    foundSalt,
    foundCopper,
    foundCircuit,
    foundThermostat,
    foundTransport,
    foundWater,
    foundPulse,
    math.linearSolved,
    math.waveSolved,
    math.gatesSolved,
    math.binarySolved,
    math.graphSolved,
    math.recurrenceSolved,
  ]
  const discoveryCount = discoveryFlags.filter(Boolean).length

  const achievements: AchievementItem[] = [
    { id: 'valley', title: '初探河谷', description: '完成盐水蒸馏并打开洞穴入口。', unlocked: valleyDone },
    { id: 'cave', title: '矿脉行者', description: '铸造冷却铜件并修复矿车轨道。', unlocked: caveDone },
    { id: 'light', title: '重燃微光', description: '在遗迹恢复检修照明并打开检修门。', unlocked: foundCircuit },
    { id: 'thermostat', title: '热平衡师', description: '完成样品自动恒温回路实验。', unlocked: foundThermostat },
    { id: 'transport', title: '分毫不差', description: '完成定量送料，恰好回收 12 粒样品。', unlocked: foundTransport },
    { id: 'water', title: '自动水务', description: '搭建泵阀管路并在 18.0 L 自动停泵。', unlocked: foundWater },
    { id: 'pulse', title: '脉冲工程师', description: '利用定时脉冲在安全温度内充满深层核心。', unlocked: foundPulse },
    { id: 'core-end', title: '以太重燃', description: '阅读旧日观测日志并点亮深层以太核心。', unlocked: core.activated && foundArchive },
    { id: 'math-m1', title: '观测校准师', description: '完成观测塔的线性标定与谐波叠加实验。', unlocked: obsDone },
    { id: 'math-m2', title: '布尔架构师', description: '完成逻辑中继站的真值表联锁与二进制校验。', unlocked: logicDone },
    { id: 'math-m3', title: '算法调度官', description: '完成递归调度中枢的最短路与迭代收敛控制。', unlocked: schedDone },
  ]

  const zeroTripCircuit = foundCircuit && ruins.wiring.trip === null
  const allPhysicsDiscoveries = [foundSalt, foundCopper, foundCircuit, foundThermostat, foundTransport, foundWater, foundPulse].every(Boolean) && foundArchive

  const challenges: ChallengeItem[] = [
    {
      id: 'clean-circuit',
      title: '稳健布线',
      description: '在无过流故障状态下保持检修照明通电并解锁检修门。',
      completed: zeroTripCircuit,
    },
    {
      id: 'clean-pulse',
      title: '零超温充能',
      description: '在深层能源室不触发过热保护，一次性将核心充能至 100%。',
      completed: core.cleanCharge,
    },
    {
      id: 'full-archive',
      title: '全图鉴考察',
      description: '记录物理线全部 7 项实验流程，并阅读深层能源室的旧日观测日志。',
      completed: allPhysicsDiscoveries,
    },
    {
      id: 'math-master',
      title: '数理通解',
      description: '完成数学与逻辑控制线全部 6 个核心数学谜题并阅读算法手记。',
      completed: obsDone && logicDone && schedDone && math.mathNoteRead,
    },
  ]

  const techStats = computeTechPoints(valley, cave, ruins, core, math, tech)

  return {
    chapters,
    foundSalt,
    foundCopper,
    foundCircuit,
    foundThermostat,
    foundTransport,
    foundWater,
    foundPulse,
    foundCrystal,
    foundArchive,
    foundLinear: math.linearSolved,
    foundWave: math.waveSolved,
    foundLogic: math.gatesSolved,
    foundBinary: math.binarySolved,
    foundGraph: math.graphSolved,
    foundRecurrence: math.recurrenceSolved,
    foundMathNote: math.mathNoteRead,
    discoveryCount,
    discoveryTotal: discoveryFlags.length,
    achievements,
    achievementCount: achievements.filter((item) => item.unlocked).length,
    challenges,
    challengeCount: challenges.filter((item) => item.completed).length,
    techEarned: techStats.earned,
    techAvailable: techStats.available,
    techUnlockedCount: tech.unlocked.length,
  }
}

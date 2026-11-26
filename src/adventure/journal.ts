import type { CaveSave } from './caveProgress'
import type { CoreSave } from './coreState'
import type { ValleySave } from './progress'
import type { RuinsSave } from './ruinsState'

export type RegionId = 'valley' | 'cave' | 'ruins' | 'core'

export interface ChapterStatus {
  id: RegionId
  kicker: string
  name: string
  summary: string
  unlocked: boolean
  completed: boolean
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
  discoveryCount: number
  discoveryTotal: number
  achievements: AchievementItem[]
  achievementCount: number
  challenges: ChallengeItem[]
  challengeCount: number
}

export function summarizeExploration(
  valley: ValleySave,
  cave: CaveSave,
  ruins: RuinsSave,
  core: CoreSave,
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

  const chapters: ChapterStatus[] = [
    {
      id: 'valley',
      kicker: '序章',
      name: '河谷实验站',
      summary: '采集盐水并完成简单蒸馏，恢复实验站供水与洞穴供电。',
      unlocked: true,
      completed: valleyDone,
    },
    {
      id: 'cave',
      kicker: '第一章',
      name: '铜矿洞穴',
      summary: '采掘铜矿与煤，在熔炼台铸造铜件并修复矿车轨道。',
      unlocked: valleyDone,
      completed: caveDone,
    },
    {
      id: 'ruins',
      kicker: '第二章',
      name: '遗迹检修间',
      summary: '恢复直流照明、搭建恒温回路、定量回收与自动供水系统。',
      unlocked: valleyDone && caveDone,
      completed: foundWater,
    },
    {
      id: 'core',
      kicker: '第三章',
      name: '深层能源室',
      summary: '采集催化晶体，利用定时脉冲安全充能并点亮以太核心。',
      unlocked: valleyDone && caveDone && foundWater,
      completed: core.activated,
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
  ]

  const zeroTripCircuit = foundCircuit && ruins.wiring.trip === null
  const allDiscoveries = discoveryCount === discoveryFlags.length && foundArchive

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
      description: '记录全部 7 项实验流程，并阅读深层能源室的旧日观测日志。',
      completed: allDiscoveries,
    },
  ]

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
    discoveryCount,
    discoveryTotal: discoveryFlags.length,
    achievements,
    achievementCount: achievements.filter((item) => item.unlocked).length,
    challenges,
    challengeCount: challenges.filter((item) => item.completed).length,
  }
}

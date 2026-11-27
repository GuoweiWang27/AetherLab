import { explorationKeys } from './explorationStorage'
import type { CaveSave } from './caveProgress'
import { newChemBranch, newFoundry } from './chemState'
import type { ChemBranchSave, FoundrySave } from './chemState'
import type { CoreSave } from './coreState'
import type { MathBranchSave } from './mathState'
import type { ValleySave } from './progress'
import type { RuinsSave } from './ruinsState'

export type TechId =
  | 'home-distill'
  | 'home-calibration'
  | 'home-logic'
  | 'home-optimization'
  | 'home-smelting'
  | 'home-foundry'
  | 'home-automation'
  | 'home-separation'
  | 'home-titration'

export interface TechNode {
  id: TechId
  branch: 'origin' | 'math' | 'physics' | 'chemistry'
  title: string
  cost: number
  description: string
  labHint: string
}

export const techNodes: readonly TechNode[] = [
  {
    id: 'home-distill',
    branch: 'origin',
    title: '自宅蒸馏蓝图',
    cost: 1,
    description: '掌握盐水蒸发与冷凝分离，可在自宅自由实验室快速复现溶液实验。',
    labHint: '前往自由实验室，使用「盐水扩散」模板继续深入实验。',
  },
  {
    id: 'home-calibration',
    branch: 'math',
    title: '函数与波形标定仪',
    cost: 1,
    description: '掌握线性校准与谐波叠加原理，解锁自宅高精度读数思路。',
    labHint: '在自由实验室结合检查器与实验记录图表观察定量变化。',
  },
  {
    id: 'home-logic',
    branch: 'math',
    title: '布尔逻辑与编码手册',
    cost: 2,
    description: '掌握真值表与二进制校验，解锁数字控制设计图鉴。',
    labHint: '可在自宅记录多组对比实验条件与结果。',
  },
  {
    id: 'home-optimization',
    branch: 'math',
    title: '图论与迭代稳态算法',
    cost: 2,
    description: '掌握最短路径与递推收敛分析，完成数学线核心算法沉淀。',
    labHint: '已点亮数学线终极科技，可在自由实验室探索复杂稳态系统。',
  },
  {
    id: 'home-smelting',
    branch: 'physics',
    title: '高温冶炼与相变工艺',
    cost: 1,
    description: '掌握金属熔融与冷却控制，解锁热成像与相变实验蓝图。',
    labHint: '前往自由实验室使用「热与相变」模板并开启热成像观察。',
  },
  {
    id: 'home-foundry',
    branch: 'physics',
    title: '玻璃退火与稳压配电',
    cost: 2,
    description: '掌握热应力退火工艺与过流限流配电，提升高温实验安全性。',
    labHint: '可在自由实验室用玻璃容器搭配熔岩与冷却刷测试耐热结构。',
  },
  {
    id: 'home-automation',
    branch: 'physics',
    title: '直流反馈与脉冲供能',
    cost: 2,
    description: '掌握恒温、定量、液位与定时脉冲反馈，形成完整自动化知识库。',
    labHint: '可在自由实验室组合催化、加热与冷却搭建持续反应装置。',
  },
  {
    id: 'home-separation',
    branch: 'chemistry',
    title: '相分离与重结晶工艺',
    cost: 1,
    description: '掌握三相密度分层与温差重结晶，解锁高纯材料提纯蓝图。',
    labHint: '可在自由实验室倒入油、水与盐观察分层，并用加热/冷却控制结晶。',
  },
  {
    id: 'home-titration',
    branch: 'chemistry',
    title: '催化与精准滴定手册',
    cost: 2,
    description: '掌握浓度配比、催化降能垒与酸碱中和滴定，完成化学线核心沉淀。',
    labHint: '可在自由实验室组合盐水、催化晶体与搅拌棒观察反应加速与扩散。',
  },
] as const

export interface TechSave {
  unlocked: TechId[]
}

const key = explorationKeys.tech
let session: TechSave = { unlocked: [] }

export function readTech(): TechSave {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<TechSave> | null
    if (!raw || !Array.isArray(raw.unlocked)) return { unlocked: [] }
    const valid = new Set(techNodes.map((n) => n.id))
    const unlocked = raw.unlocked.filter((id): id is TechId => typeof id === 'string' && valid.has(id as TechId))
    return { unlocked: Array.from(new Set(unlocked)) }
  } catch {
    return session
  }
}

export function saveTech(value: TechSave) {
  session = value
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep playable in memory. */ }
}

export function computeTechPoints(
  valley: ValleySave,
  cave: CaveSave,
  ruins: RuinsSave,
  core: CoreSave,
  math: MathBranchSave,
  tech: TechSave,
  chem: ChemBranchSave = newChemBranch,
  foundry: FoundrySave = newFoundry,
) {
  let earned = 0
  if (valley.stage === 'deliver' || valley.stage === 'cave' || valley.stage === 'complete') earned += 1
  // Physics branch
  if (cave.stage === 'repair' || cave.stage === 'done') earned += 1
  if (ruins.opened) earned += 1
  if (ruins.regulated) earned += 1
  if (ruins.sorted) earned += 1
  if (ruins.supplied) earned += 1
  if (core.charged) earned += 1
  if (core.activated) earned += 1
  if (foundry.annealSolved) earned += 1
  if (foundry.distributionSolved) earned += 1
  // Math branch
  if (math.linearSolved) earned += 1
  if (math.waveSolved) earned += 1
  if (math.gatesSolved) earned += 1
  if (math.binarySolved) earned += 1
  if (math.graphSolved) earned += 1
  if (math.recurrenceSolved) earned += 1
  // Chemistry branch
  if (chem.densitySolved) earned += 1
  if (chem.crystalSolved) earned += 1
  if (chem.dilutionSolved) earned += 1
  if (chem.catalysisSolved) earned += 1
  if (chem.titrationSolved) earned += 1
  if (chem.balanceSolved) earned += 1

  const spent = tech.unlocked.reduce((sum, id) => sum + (techNodes.find((n) => n.id === id)?.cost ?? 0), 0)
  return {
    earned,
    spent,
    available: Math.max(0, earned - spent),
  }
}

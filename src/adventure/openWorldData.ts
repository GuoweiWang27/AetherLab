export const worldWidth = 2400
export const worldHeight = 1800
export const fogCellSize = 100
export const fogCols = worldWidth / fogCellSize // 24
export const fogRows = worldHeight / fogCellSize // 18

export type BiomeId = 'home' | 'math' | 'physics' | 'chemistry' | 'ruins'
export type ResourceId = 'salt' | 'copper' | 'coal' | 'quartz' | 'oil' | 'crystal'

export const resourceMeta: Record<ResourceId, { name: string; color: string; desc: string }> = {
  salt: { name: '盐晶', color: '#e8f1f2', desc: '河谷与湿地析出的白色结晶盐。' },
  copper: { name: '原铜矿', color: '#d88b5a', desc: '矿脉中富含天然金属铜的矿石。' },
  coal: { name: '煤炭', color: '#586272', desc: '高热值燃料，用于冶炼与高温炉。' },
  quartz: { name: '石英砂', color: '#e6d8b5', desc: '高温熔融后可退火制成耐热玻璃。' },
  oil: { name: '原油', color: '#b58843', desc: '湿地浅滩浮层的烃类液体样本。' },
  crystal: { name: '催化晶体', color: '#78f0dc', desc: '可显著降低反应活化能的稀有晶体。' },
}

export type StationKind =
  | 'home'
  | 'separator'
  | 'smelter'
  | 'anneal'
  | 'distribution'
  | 'light'
  | 'heat'
  | 'transport'
  | 'water'
  | 'pulse'
  | 'linear'
  | 'wave'
  | 'gates'
  | 'binary'
  | 'graph'
  | 'recurrence'
  | 'density'
  | 'crystal'
  | 'dilution'
  | 'catalysis'
  | 'titration'
  | 'balance'
  | 'lore'

export interface WorldPoi {
  id: string
  name: string
  biome: BiomeId
  kind: StationKind
  x: number
  y: number
  subtitle: string
  loreText?: string
}

export interface ResourceNode {
  id: string
  resource: ResourceId
  biome: BiomeId
  x: number
  y: number
}

export interface HomeBuilding {
  id: string
  name: string
  techCost: number
  materials: Partial<Record<ResourceId, number>>
  description: string
  offsetX: number
  offsetY: number
  color: string
}

export const biomeInfo: Record<BiomeId, { name: string; color: string; ground: string }> = {
  home: { name: '河谷自宅基地', color: '#eac69a', ground: '#243a3e' },
  math: { name: '星穹观测高地', color: '#6ee7d8', ground: '#1a2d40' },
  physics: { name: '铜矿与地热谷', color: '#f0a86e', ground: '#342524' },
  chemistry: { name: '盐碱湿地与温室', color: '#7ed89c', ground: '#1d3832' },
  ruins: { name: '古代遗迹深谷', color: '#9ab6ea', ground: '#1c2836' },
}

export function getBiomeAt(x: number, y: number): BiomeId {
  if (x >= 900 && x <= 1500 && y >= 650 && y <= 1150) return 'home'
  if (y < 650) return 'math'
  if (y > 1150) return 'chemistry'
  if (x > 1500) return 'physics'
  return 'ruins'
}

export const worldPois: readonly WorldPoi[] = [
  // Central Home Valley
  { id: 'home-base', name: '我的自宅实验室', biome: 'home', kind: 'home', x: 1200, y: 900, subtitle: '建造设施 · 查看背包 · 进入自由沙盒' },
  { id: 'valley-sep', name: '河谷蒸馏站', biome: 'home', kind: 'separator', x: 1030, y: 970, subtitle: '盐水蒸发与冷凝分离实验' },
  {
    id: 'lore-home', name: '河谷路标石碑', biome: 'home', kind: 'lore', x: 1350, y: 960,
    subtitle: '阅读前人留下的探索指引',
    loreText: '“北上是星穹观测高地（数学与信号），东边是铜矿与地热谷（物理与冶炼），南边是盐碱湿地与温室（化学与生态），西边是古代遗迹深谷（电路与自动化）。没有固定顺序，想去哪就去哪，采回的材料和点亮的科技点都能带回自宅建造！”',
  },

  // North: Math Highlands
  { id: 'm-linear', name: '线性标定观测塔', biome: 'math', kind: 'linear', x: 1020, y: 470, subtitle: '一次函数 y = kx + b 传感器标定' },
  { id: 'm-wave', name: '谐波信号阵列', biome: 'math', kind: 'wave', x: 1380, y: 460, subtitle: '正弦波频率与振幅叠加匹配' },
  { id: 'm-gates', name: '布尔逻辑中继机柜', biome: 'math', kind: 'gates', x: 860, y: 260, subtitle: '两级逻辑门 8 行真值表联锁' },
  { id: 'm-binary', name: '二进制编码门', biome: 'math', kind: 'binary', x: 1200, y: 210, subtitle: '4 位二进制权重与偶校验编码' },
  { id: 'm-graph', name: '管网最短路沙盘', biome: 'math', kind: 'graph', x: 1560, y: 260, subtitle: '6 节点带权能源网络最优路径' },
  { id: 'm-recurrence', name: '递推稳态主控台', biome: 'math', kind: 'recurrence', x: 1820, y: 430, subtitle: '线性递推不动点收敛控制' },
  {
    id: 'lore-math', name: '星穹算法石碑', biome: 'math', kind: 'lore', x: 1200, y: 360,
    subtitle: '阅读星穹高地观测手记',
    loreText: '“函数标定让测量诚实，正弦叠加描绘周期，布尔代数守住安全，图论与递推让复杂系统在有限能耗下稳态运转。”',
  },

  // East: Physics & Geothermal Valley
  { id: 'p-smelter', name: '古铜矿熔炼炉', biome: 'physics', kind: 'smelter', x: 1710, y: 840, subtitle: '原生铜熔化、入模与冷却铸造' },
  { id: 'p-anneal', name: '地热玻璃退火窑', biome: 'physics', kind: 'anneal', x: 1960, y: 740, subtitle: '石英熔融与退火消除热应力' },
  { id: 'p-dist', name: '稳压配电控制台', biome: 'physics', kind: 'distribution', x: 2040, y: 1020, subtitle: '自由拖拽接线 · 2.5A 保险丝限流配电' },
  {
    id: 'lore-physics', name: '地热工坊碑铭', biome: 'physics', kind: 'lore', x: 1830, y: 990,
    subtitle: '阅读地热工坊记录',
    loreText: '“金属相变看熔点，玻璃完整看退火，电力安全看欧姆定律与过流保护。亲手拉好每一根导线，就能感受到能量流动的真实规律。”',
  },

  // South: Chemistry Wetland & Greenhouse
  { id: 'c-density', name: '湿地密度分层塔', biome: 'chemistry', kind: 'density', x: 960, y: 1320, subtitle: '油 / 盐水 / 细沙三相静置分层' },
  { id: 'c-crystal', name: '温差重结晶槽', biome: 'chemistry', kind: 'crystal', x: 1360, y: 1330, subtitle: '利用溶解度曲线升温全溶、降温析晶' },
  { id: 'c-dilution', name: '温室浓度配液台', biome: 'chemistry', kind: 'dilution', x: 840, y: 1560, subtitle: 'C₁V₁ = C₂V₂ 精准稀释 6% 培养液' },
  { id: 'c-catalysis', name: '催化反应釜', biome: 'chemistry', kind: 'catalysis', x: 1200, y: 1610, subtitle: '催化晶体降活化能与温和温控协同' },
  { id: 'c-titration', name: '酸碱中和滴定台', biome: 'chemistry', kind: 'titration', x: 1560, y: 1560, subtitle: '指示剂变色与 pH 突跃等当点滴定' },
  { id: 'c-balance', name: '质量守恒配平台', biome: 'chemistry', kind: 'balance', x: 1860, y: 1410, subtitle: '原子守恒化学方程式配平' },
  {
    id: 'lore-chem', name: '湿地生态日志碑', biome: 'chemistry', kind: 'lore', x: 1200, y: 1440,
    subtitle: '阅读物质转化手记',
    loreText: '“互不相溶者按密度自排，溶质多少看温度曲线，反应快慢看活化能垒，前后原子永远守恒。”',
  },

  // West: Ancient Ruins & Automation
  { id: 'r-light', name: '遗迹检修接线台', biome: 'ruins', kind: 'light', x: 700, y: 780, subtitle: '自由摆件接线 · 恢复直流检修照明' },
  { id: 'r-heat', name: '遗迹样品恒温台', biome: 'ruins', kind: 'heat', x: 520, y: 920, subtitle: '电阻加热与回差温控自动启停' },
  { id: 'r-transport', name: '遗迹定量输送台', biome: 'ruins', kind: 'transport', x: 640, y: 1060, subtitle: '送料计数反馈 · 精准回收 12 粒' },
  { id: 'r-water', name: '遗迹自动供水台', biome: 'ruins', kind: 'water', x: 380, y: 810, subtitle: '水泵阀门接管 · 18.0 L 液位自动停泵' },
  { id: 'r-pulse', name: '深层脉冲充能核心', biome: 'ruins', kind: 'pulse', x: 250, y: 1020, subtitle: '定时脉冲占空比安全充满以太核心' },
  {
    id: 'lore-ruins', name: '遗迹中枢残碑', biome: 'ruins', kind: 'lore', x: 460, y: 1040,
    subtitle: '阅读遗迹自动化档案',
    loreText: '“照明、恒温、定量回收、液位供水与定时脉冲，是古代实验室最精密的五套闭环控制系统。”',
  },
] as const

export const resourceNodes: readonly ResourceNode[] = [
  // Home & River
  { id: 'res-salt-1', resource: 'salt', biome: 'home', x: 1110, y: 1050 },
  { id: 'res-salt-2', resource: 'salt', biome: 'chemistry', x: 1090, y: 1270 },
  // East Mines
  { id: 'res-copper-1', resource: 'copper', biome: 'physics', x: 1620, y: 770 },
  { id: 'res-copper-2', resource: 'copper', biome: 'physics', x: 1840, y: 860 },
  { id: 'res-coal-1', resource: 'coal', biome: 'physics', x: 1660, y: 980 },
  { id: 'res-coal-2', resource: 'coal', biome: 'physics', x: 1920, y: 1080 },
  { id: 'res-quartz-1', resource: 'quartz', biome: 'physics', x: 2140, y: 840 },
  { id: 'res-quartz-2', resource: 'quartz', biome: 'math', x: 1520, y: 500 },
  // South Wetland
  { id: 'res-oil-1', resource: 'oil', biome: 'chemistry', x: 840, y: 1380 },
  { id: 'res-oil-2', resource: 'oil', biome: 'chemistry', x: 1470, y: 1420 },
  { id: 'res-crystal-1', resource: 'crystal', biome: 'chemistry', x: 1060, y: 1520 },
  // West Ruins & North
  { id: 'res-crystal-2', resource: 'crystal', biome: 'ruins', x: 350, y: 940 },
  { id: 'res-copper-3', resource: 'copper', biome: 'ruins', x: 580, y: 740 },
  { id: 'res-quartz-3', resource: 'quartz', biome: 'math', x: 900, y: 400 },
] as const

export const homeBuildings: readonly HomeBuilding[] = [
  {
    id: 'b-distill',
    name: '庭院蒸馏塔',
    techCost: 1,
    materials: { salt: 1 },
    description: '在自宅庭院搭建小型蒸馏装置，随时开展盐水提纯与溶液实验。',
    offsetX: -76,
    offsetY: -22,
    color: '#6ec9d6',
  },
  {
    id: 'b-forge',
    name: '自宅铸造炉',
    techCost: 1,
    materials: { copper: 1, coal: 1 },
    description: '用采回的铜矿与煤在庭院落成微型熔炼炉，解锁热相变工艺。',
    offsetX: 78,
    offsetY: -22,
    color: '#e5955c',
  },
  {
    id: 'b-observatory',
    name: '屋顶星穹天线',
    techCost: 2,
    materials: { quartz: 1 },
    description: '在自宅架设信号接收阵列，随时复现函数标定与波形分析。',
    offsetX: 0,
    offsetY: -66,
    color: '#7cf0df',
  },
  {
    id: 'b-power',
    name: '稳压配电柜',
    techCost: 2,
    materials: { copper: 2 },
    description: '为自宅实验室接通稳定直流母线与保护回路。',
    offsetX: -78,
    offsetY: 36,
    color: '#9bbbf0',
  },
  {
    id: 'b-chem',
    name: '催化温室棚',
    techCost: 2,
    materials: { crystal: 1, oil: 1 },
    description: '培育高纯催化晶体，强化自宅化学反应与扩散实验。',
    offsetX: 78,
    offsetY: 36,
    color: '#7fe2a0',
  },
  {
    id: 'b-aether',
    name: '微型以太核心塔',
    techCost: 3,
    materials: { crystal: 2, quartz: 2 },
    description: '终极自宅地标！建成后在自宅庭院点亮永恒青蓝能量光柱。',
    offsetX: 0,
    offsetY: 66,
    color: '#8cfaf0',
  },
] as const

export const repairablePois = worldPois.filter((p) => p.kind !== 'home' && p.kind !== 'lore')

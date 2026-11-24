export const MaterialId = {
  Air: 0, Wall: 1, Stone: 2, Sand: 3, Water: 4, Oil: 5, Wood: 6, Fire: 7,
  Smoke: 8, Ash: 9, Glass: 10, Iron: 11, Copper: 12, Oxygen: 13,
} as const
export type MaterialId = typeof MaterialId[keyof typeof MaterialId]

export interface MaterialDefinition {
  id: string
  code: MaterialId
  name: string
  english: string
  category: 'basics' | 'solids' | 'powders' | 'liquids' | 'gases' | 'metals' | 'energy'
  state: string
  color: string
  description: string
  motion: 'empty' | 'static' | 'powder' | 'liquid' | 'gas'
  density: number
  opacity?: number
  rise?: number
  transient?: { ticks: number; jitter: number; product: MaterialId }
  fuel?: { ticks: number; product: MaterialId }
}

const M = MaterialId

export const materialRules: Readonly<Record<MaterialId, MaterialDefinition>> = {
  [M.Air]: { id: 'air', code: M.Air, name: '空气', english: 'Air', category: 'basics', state: '空格', color: '#9db4c0', motion: 'empty', density: 0, description: '代表网格中的空位。用空气作画可以清除材料。' },
  [M.Wall]: { id: 'wall', code: M.Wall, name: '墙体', english: 'Wall', category: 'solids', state: '固态', color: '#8d9db7', motion: 'static', density: 4, description: '固定的实验边界，可用于搭建容器、隔板与流道。' },
  [M.Stone]: { id: 'stone', code: M.Stone, name: '石头', english: 'Stone', category: 'solids', state: '固态', color: '#b7adb1', motion: 'static', density: 3, description: '用于构建平台、地形与其他固定结构的基础材料。' },
  [M.Sand]: { id: 'sand', code: M.Sand, name: '沙子', english: 'Sand', category: 'powders', state: '颗粒', color: '#ebbb75', motion: 'powder', density: 2, description: '遇到障碍时向斜下方移动并堆积，在水中会按游戏密度下沉。' },
  [M.Water]: { id: 'water', code: M.Water, name: '水', english: 'Water', category: 'liquids', state: '液态', color: '#71a9f2', motion: 'liquid', density: 1, description: '受重力下落并横向扩散。水会沉到油下面，也能扑灭接触到的火焰。' },
  [M.Oil]: { id: 'oil', code: M.Oil, name: '油', english: 'Oil', category: 'liquids', state: '液态', color: '#c69a45', motion: 'liquid', density: 0.72, fuel: { ticks: 90, product: M.Smoke }, description: '密度权重低于水，会浮在上层。引燃后最终转成烟雾。' },
  [M.Wood]: { id: 'wood', code: M.Wood, name: '木头', english: 'Wood', category: 'solids', state: '固态', color: '#ad785b', motion: 'static', density: 0.65, fuel: { ticks: 135, product: M.Ash }, description: '固定的可燃材料。燃烧时会冒烟，烧尽后变成灰烬。' },
  [M.Fire]: { id: 'fire', code: M.Fire, name: '火焰', english: 'Fire', category: 'energy', state: '短时效果', color: '#ff9c4c', motion: 'gas', density: 0.04, rise: 0.43, transient: { ticks: 37, jitter: 37, product: M.Smoke }, description: '短暂上升并引燃接触到的木头和油。接触水时熄灭。' },
  [M.Smoke]: { id: 'smoke', code: M.Smoke, name: '烟雾', english: 'Smoke', category: 'gases', state: '气态', color: '#a1adba', motion: 'gas', density: 0.08, opacity: 0.43, rise: 0.29, transient: { ticks: 128, jitter: 80, product: M.Air }, description: '较轻的短时气体，向上漂移、横向扩散，随后散去。' },
  [M.Ash]: { id: 'ash', code: M.Ash, name: '灰烬', english: 'Ash', category: 'powders', state: '颗粒', color: '#858992', motion: 'powder', density: 0.45, description: '木头烧尽留下的轻质颗粒，会下落并堆积，可停留在较重液体上方。' },
  [M.Glass]: { id: 'glass', code: M.Glass, name: '玻璃', english: 'Glass', category: 'solids', state: '固态', color: '#a3d1dc', motion: 'static', density: 2.5, opacity: 0.54, description: '半透明的固定材料，可用来建造可观察边界。玻璃会阻挡液体、气体及颗粒。' },
  [M.Iron]: { id: 'iron', code: M.Iron, name: '铁', english: 'Iron', category: 'metals', state: '固态', color: '#9baab7', motion: 'static', density: 7.8, description: '灰色固定金属，可构成不燃烧的实验隔板。' },
  [M.Copper]: { id: 'copper', code: M.Copper, name: '铜', english: 'Copper', category: 'metals', state: '固态', color: '#d18466', motion: 'static', density: 8.9, description: '暖铜色固定金属，可构成不燃烧的实验结构。' },
  [M.Oxygen]: { id: 'oxygen', code: M.Oxygen, name: '氧气', english: 'Oxygen', category: 'gases', state: '气态', color: '#81d7e0', motion: 'gas', density: 0.16, opacity: 0.36, description: '在空格间扩散。与火焰接触时促进点燃，并可能被燃烧消耗。' },
}

export const materials = Object.values(materialRules)

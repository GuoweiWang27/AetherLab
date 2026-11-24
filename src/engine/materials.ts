export const MaterialId = {
  Air: 0, Wall: 1, Stone: 2, Sand: 3, Water: 4, Oil: 5, Wood: 6, Fire: 7,
  Smoke: 8, Ash: 9, Glass: 10, Iron: 11, Copper: 12, Oxygen: 13, Ice: 14, Steam: 15, Lava: 16,
  Salt: 17, Saltwater: 18, Catalyst: 19,
} as const
export type MaterialId = typeof MaterialId[keyof typeof MaterialId]

export interface MaterialDefinition {
  id: string
  code: MaterialId
  name: string
  english: string
  category: 'basics' | 'solids' | 'powders' | 'liquids' | 'gases' | 'metals' | 'energy' | 'chemistry'
  state: string
  color: string
  description: string
  motion: 'empty' | 'static' | 'powder' | 'liquid' | 'gas'
  density: number
  opacity?: number
  rise?: number
  conductivity?: number
  defaultTemperature?: number
  transient?: { ticks: number; jitter: number; product: MaterialId }
  fuel?: { ticks: number; product: MaterialId }
}

const M = MaterialId

export const materialRules: Readonly<Record<MaterialId, MaterialDefinition>> = {
  [M.Air]: { id: 'air', code: M.Air, name: '空气', english: 'Air', category: 'basics', state: '空格', color: '#9db4c0', motion: 'empty', density: 0, conductivity: 0.18, description: '代表网格中的空位。用空气作画可以清除材料。' },
  [M.Wall]: { id: 'wall', code: M.Wall, name: '墙体', english: 'Wall', category: 'solids', state: '固态', color: '#8d9db7', motion: 'static', density: 4, description: '结构固体，可用于搭建容器、隔板与流道。' },
  [M.Stone]: { id: 'stone', code: M.Stone, name: '石头', english: 'Stone', category: 'solids', state: '固态', color: '#b7adb1', motion: 'static', density: 3, description: '用于构建平台、地形与其他结构的基础材料。' },
  [M.Sand]: { id: 'sand', code: M.Sand, name: '沙子', english: 'Sand', category: 'powders', state: '颗粒', color: '#ebbb75', motion: 'powder', density: 2, description: '遇到障碍时向斜下方移动并堆积，在水中会按游戏密度下沉。' },
  [M.Water]: { id: 'water', code: M.Water, name: '水', english: 'Water', category: 'liquids', state: '液态', color: '#71a9f2', motion: 'liquid', density: 1, conductivity: 0.64, description: '受重力下落并横向扩散。水会沉到油下面，也能扑灭接触到的火焰。' },
  [M.Oil]: { id: 'oil', code: M.Oil, name: '油', english: 'Oil', category: 'liquids', state: '液态', color: '#c69a45', motion: 'liquid', density: 0.72, fuel: { ticks: 90, product: M.Smoke }, description: '密度权重低于水，会浮在上层。引燃后最终转成烟雾。' },
  [M.Wood]: { id: 'wood', code: M.Wood, name: '木头', english: 'Wood', category: 'solids', state: '固态', color: '#ad785b', motion: 'static', density: 0.65, conductivity: 0.25, fuel: { ticks: 135, product: M.Ash }, description: '可燃固体。燃烧时会冒烟，烧尽后变成灰烬。' },
  [M.Fire]: { id: 'fire', code: M.Fire, name: '火焰', english: 'Fire', category: 'energy', state: '短时效果', color: '#ff9c4c', motion: 'gas', density: 0.04, defaultTemperature: 410, rise: 0.43, transient: { ticks: 37, jitter: 37, product: M.Smoke }, description: '短暂上升并引燃接触到的木头和油。接触水时熄灭。' },
  [M.Smoke]: { id: 'smoke', code: M.Smoke, name: '烟雾', english: 'Smoke', category: 'gases', state: '气态', color: '#a1adba', motion: 'gas', density: 0.08, opacity: 0.43, rise: 0.29, transient: { ticks: 128, jitter: 80, product: M.Air }, description: '较轻的短时气体，向上漂移、横向扩散，随后散去。' },
  [M.Ash]: { id: 'ash', code: M.Ash, name: '灰烬', english: 'Ash', category: 'powders', state: '颗粒', color: '#858992', motion: 'powder', density: 0.45, description: '木头烧尽留下的轻质颗粒，会下落并堆积，可停留在较重液体上方。' },
  [M.Glass]: { id: 'glass', code: M.Glass, name: '玻璃', english: 'Glass', category: 'solids', state: '固态', color: '#a3d1dc', motion: 'static', density: 2.5, conductivity: 0.4, opacity: 0.54, description: '半透明固体，可用来建造可观察边界。玻璃会阻挡液体、气体及颗粒。' },
  [M.Iron]: { id: 'iron', code: M.Iron, name: '铁', english: 'Iron', category: 'metals', state: '固态', color: '#9baab7', motion: 'static', density: 7.8, conductivity: 0.86, description: '灰色金属，可构成不燃烧的实验隔板。' },
  [M.Copper]: { id: 'copper', code: M.Copper, name: '铜', english: 'Copper', category: 'metals', state: '固态', color: '#d18466', motion: 'static', density: 8.9, conductivity: 1, description: '暖铜色金属，可构成不燃烧的实验结构。' },
  [M.Oxygen]: { id: 'oxygen', code: M.Oxygen, name: '氧气', english: 'Oxygen', category: 'gases', state: '气态', color: '#81d7e0', motion: 'gas', density: 0.16, opacity: 0.36, description: '在空格间扩散。与火焰接触时促进点燃，并可能被燃烧消耗。' },
  [M.Ice]: { id: 'ice', code: M.Ice, name: '冰', english: 'Ice', category: 'solids', state: '固态', color: '#86ceff', motion: 'static', density: 0.91, opacity: 0.8, conductivity: 0.54, defaultTemperature: -25, description: '受重力作用的水的固态，可浮在水上。加热后融化。' },
  [M.Steam]: { id: 'steam', code: M.Steam, name: '蒸汽', english: 'Steam', category: 'gases', state: '气态', color: '#c7e5ef', motion: 'gas', density: 0.1, opacity: 0.47, rise: 0.32, conductivity: 0.29, defaultTemperature: 128, description: '水受热形成的气体。会上升，冷却后凝结成水。' },
  [M.Lava]: { id: 'lava', code: M.Lava, name: '熔岩', english: 'Lava', category: 'liquids', state: '液态', color: '#ff6350', motion: 'liquid', density: 2.7, conductivity: 0.7, defaultTemperature: 1150, description: '缓慢流动的高温液体，会加热附近格点，冷却后凝固成石头。' },
  [M.Salt]: { id: 'salt', code: M.Salt, name: '盐', english: 'Salt', category: 'chemistry', state: '颗粒', color: '#e8d6eb', motion: 'powder', density: 2.15, description: '盐颗粒会下落并堆积，接触水时有机会溶解成盐水。' },
  [M.Saltwater]: { id: 'saltwater', code: M.Saltwater, name: '盐水', english: 'Saltwater', category: 'chemistry', state: '液态', color: '#58d7c2', motion: 'liquid', density: 1.16, conductivity: 0.6, description: '一格代表一份水与一份盐。足够热且上方有空格时会析出盐并放出蒸汽。' },
  [M.Catalyst]: { id: 'catalyst', code: M.Catalyst, name: '催化晶体', english: 'Catalyst', category: 'chemistry', state: '固态', color: '#be96fb', motion: 'static', density: 2.35, description: '虚构材料。相邻时将盐的溶解几率提高到三倍，自身保持原样。' },
}

export const materials = Object.values(materialRules)

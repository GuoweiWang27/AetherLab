export const categories = [
  { id: 'basics', name: '基础', english: 'BASICS' },
  { id: 'solids', name: '固体', english: 'SOLIDS' },
  { id: 'powders', name: '粉末', english: 'POWDERS' },
  { id: 'liquids', name: '液体', english: 'LIQUIDS' },
] as const

export type MaterialCategory = typeof categories[number]['id']

interface MaterialDefinition {
  id: string
  name: string
  english: string
  category: MaterialCategory
  state: string
  color: string
  description: string
}

export const materials = [
  { id: 'air', name: '空气', english: 'Air', category: 'basics', state: '气体', color: '#9db4c0', description: '表示网格中的空白空间，为后续材料留出可占用的位置。' },
  { id: 'wall', name: '墙体', english: 'Wall', category: 'solids', state: '固态', color: '#8d9db7', description: '固定的实验边界，可用于搭建容器、隔板与流道。' },
  { id: 'stone', name: '石头', english: 'Stone', category: 'solids', state: '固态', color: '#b7adb1', description: '用于构建平台、地形与其他固定结构的基础材料。' },
  { id: 'sand', name: '沙子', english: 'Sand', category: 'powders', state: '颗粒', color: '#ebbb75', description: '适合观察落下、堆积和沉降的基础颗粒材料。' },
  { id: 'water', name: '水', english: 'Water', category: 'liquids', state: '液态', color: '#71a9f2', description: '适合观察水流扩散、填充容器和与颗粒相互作用的基础液体。' },
] as const satisfies readonly MaterialDefinition[]

export type Material = typeof materials[number]

export function filterMaterials(query: string): readonly Material[] {
  const term = query.trim().toLowerCase()
  return materials.filter(({ name, english }) => name.includes(term) || english.toLowerCase().includes(term))
}

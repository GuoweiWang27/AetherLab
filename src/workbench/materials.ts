import { MaterialId } from '../engine/materials'

export const categories = [
  { id: 'basics', name: '基础', english: 'BASICS' },
  { id: 'solids', name: '固体', english: 'SOLIDS' },
  { id: 'powders', name: '粉末', english: 'POWDERS' },
  { id: 'liquids', name: '液体', english: 'LIQUIDS' },
] as const

export type MaterialCategory = typeof categories[number]['id']

interface MaterialDefinition {
  id: string
  code: MaterialId
  name: string
  english: string
  category: MaterialCategory
  state: string
  color: string
  description: string
}

export const materials = [
  { id: 'air', code: MaterialId.Air, name: '空气', english: 'Air', category: 'basics', state: '空格', color: '#9db4c0', description: '代表网格中的空位。用空气作画可以清除材料。' },
  { id: 'wall', code: MaterialId.Wall, name: '墙体', english: 'Wall', category: 'solids', state: '固态', color: '#8d9db7', description: '固定的实验边界，可用于搭建容器、隔板与流道。' },
  { id: 'stone', code: MaterialId.Stone, name: '石头', english: 'Stone', category: 'solids', state: '固态', color: '#b7adb1', description: '用于构建平台、地形与其他固定结构的基础材料。' },
  { id: 'sand', code: MaterialId.Sand, name: '沙子', english: 'Sand', category: 'powders', state: '颗粒', color: '#ebbb75', description: '遇到障碍时向斜下方移动并堆积。在水中会按游戏密度下沉。' },
  { id: 'water', code: MaterialId.Water, name: '水', english: 'Water', category: 'liquids', state: '液态', color: '#71a9f2', description: '受重力下落并沿空格横向扩散，可以填充容器。' },
] as const satisfies readonly MaterialDefinition[]

export type Material = typeof materials[number]

export const materialsByCode: ReadonlyMap<MaterialId, Material> = new Map(materials.map((material) => [material.code, material]))

export function filterMaterials(query: string): readonly Material[] {
  const term = query.trim().toLowerCase()
  return materials.filter(({ name, english }) => name.includes(term) || english.toLowerCase().includes(term))
}

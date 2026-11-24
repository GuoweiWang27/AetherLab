import { materials } from '../engine/materials'
import type { MaterialDefinition } from '../engine/materials'

export { materials }
export type Material = MaterialDefinition

export const categories = [
  { id: 'basics', name: '基础', english: 'BASICS' },
  { id: 'solids', name: '固体', english: 'SOLIDS' },
  { id: 'powders', name: '粉末', english: 'POWDERS' },
  { id: 'liquids', name: '液体', english: 'LIQUIDS' },
  { id: 'chemistry', name: '化学', english: 'CHEMISTRY' },
  { id: 'gases', name: '气体', english: 'GASES' },
  { id: 'metals', name: '金属', english: 'METALS' },
  { id: 'energy', name: '能量', english: 'ENERGY' },
] as const satisfies readonly { id: MaterialDefinition['category']; name: string; english: string }[]

export type MaterialCategory = MaterialDefinition['category']

export function filterMaterials(query: string): readonly Material[] {
  const term = query.trim().toLowerCase()
  return materials.filter(({ name, english }) => name.includes(term) || english.toLowerCase().includes(term))
}

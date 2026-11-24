import { MaterialId as M } from '../engine/materials'
import type { World } from '../engine/world'

export const templates = [
  { id: 'sand', label: '沙与水', detail: '观察沙粒沉降和水的流动。' },
  { id: 'salt', label: '盐水扩散', detail: '比较清水与含盐区域的颜色。' },
  { id: 'heat', label: '热与相变', detail: '观察冷端与热端的变化。' },
] as const
export type TemplateId = typeof templates[number]['id']

export function buildTemplate(world: World, id: TemplateId) {
  const line = (x: number, y: number, endX: number, endY: number, radius: number, material: typeof M[keyof typeof M]) =>
    world.stroke({ x, y }, { x: endX, y: endY }, radius, material)

  line(72, 170, 72, 282, 6, M.Glass)
  line(72, 282, 440, 282, 6, M.Glass)
  line(440, 282, 440, 170, 6, M.Glass)
  if (id === 'sand') {
    line(100, 248, 405, 248, 20, M.Water)
    line(155, 85, 354, 85, 13, M.Sand)
  } else if (id === 'salt') {
    line(102, 251, 283, 251, 23, M.Water)
    line(292, 251, 404, 251, 23, M.Saltwater)
    line(130, 211, 223, 211, 10, M.Salt)
  } else {
    line(254, 282, 254, 197, 5, M.Glass)
    line(111, 247, 214, 247, 16, M.Lava)
    line(294, 248, 414, 248, 18, M.Ice)
  }
}

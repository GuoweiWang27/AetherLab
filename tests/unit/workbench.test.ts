import { describe, expect, it } from 'vitest'
import { toCell } from '../../src/workbench/canvas'
import { filterMaterials, materials } from '../../src/workbench/materials'

describe('material search', () => {
  it('finds Chinese and case-insensitive English names', () => {
    expect(filterMaterials('水').map(({ id }) => id)).toEqual(['water', 'saltwater'])
    expect(filterMaterials('  SAnD  ').map(({ id }) => id)).toEqual(['sand'])
  })

  it('returns all materials for an empty search and none for a missing query', () => {
    expect(filterMaterials(' ')).toEqual(materials)
    expect(filterMaterials('helium')).toEqual([])
  })
})

describe('canvas coordinates', () => {
  const bounds = { left: 20, top: 40, width: 1024, height: 576 }

  it('maps to world cells independently of displayed size', () => {
    expect(toCell(20, 40, bounds)).toEqual({ x: 0, y: 0 })
    expect(toCell(532, 328, bounds)).toEqual({ x: 256, y: 144 })
    expect(toCell(1043, 615, bounds)).toEqual({ x: 511, y: 287 })
  })

  it('returns no cell outside the canvas or with an empty viewport', () => {
    expect(toCell(1044, 40, bounds)).toBeNull()
    expect(toCell(20, 39, bounds)).toBeNull()
    expect(toCell(20, 40, { ...bounds, width: 0 })).toBeNull()
  })
})

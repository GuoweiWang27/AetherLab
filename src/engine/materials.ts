export const MaterialId = { Air: 0, Wall: 1, Stone: 2, Sand: 3, Water: 4 } as const
export type MaterialId = typeof MaterialId[keyof typeof MaterialId]

interface MaterialRule {
  motion: 'empty' | 'static' | 'powder' | 'liquid'
  density: number
}

export const materialRules = {
  [MaterialId.Air]: { motion: 'empty', density: 0 },
  [MaterialId.Wall]: { motion: 'static', density: 4 },
  [MaterialId.Stone]: { motion: 'static', density: 3 },
  [MaterialId.Sand]: { motion: 'powder', density: 2 },
  [MaterialId.Water]: { motion: 'liquid', density: 1 },
} as const satisfies Record<MaterialId, MaterialRule>

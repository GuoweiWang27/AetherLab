import { Crosshair, Eraser, Pencil, RotateCw, ThermometerSnowflake, ThermometerSun } from 'lucide-react'

export const tools = {
  brush: { label: '画笔', shortcut: 'B', icon: Pencil },
  eraser: { label: '橡皮', shortcut: 'E', icon: Eraser },
  heat: { label: '加热', shortcut: 'H', icon: ThermometerSun },
  cool: { label: '冷却', shortcut: 'C', icon: ThermometerSnowflake },
  stir: { label: '搅拌棒', shortcut: 'S', icon: RotateCw },
  inspect: { label: '检查', shortcut: 'I', icon: Crosshair },
} as const

export type Tool = keyof typeof tools

export const brush = { min: 1, max: 32, initial: 8 } as const

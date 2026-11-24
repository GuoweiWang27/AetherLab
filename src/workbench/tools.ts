import { Crosshair, Eraser, Minus, Pencil, RotateCw, Scan, Square, ThermometerSnowflake, ThermometerSun } from 'lucide-react'

export const tools = {
  brush: { label: '画笔', shortcut: 'B', icon: Pencil },
  eraser: { label: '橡皮', shortcut: 'E', icon: Eraser },
  heat: { label: '加热', shortcut: 'H', icon: ThermometerSun },
  cool: { label: '冷却', shortcut: 'C', icon: ThermometerSnowflake },
  stir: { label: '搅拌棒', shortcut: 'S', icon: RotateCw },
  inspect: { label: '检查', shortcut: 'I', icon: Crosshair },
  line: { label: '直线', shortcut: 'L', icon: Minus },
  rectangle: { label: '矩形', shortcut: 'R', icon: Square },
  select: { label: '选区', shortcut: 'V', icon: Scan },
} as const

export type Tool = keyof typeof tools
export type GeometryTool = 'line' | 'rectangle' | 'select'

export const brush = { min: 1, max: 32, initial: 8 } as const

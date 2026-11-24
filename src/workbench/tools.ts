import { Crosshair, Eraser, Pencil } from 'lucide-react'

export const tools = {
  brush: { label: '画笔', shortcut: 'B', icon: Pencil },
  eraser: { label: '橡皮', shortcut: 'E', icon: Eraser },
  inspect: { label: '检查', shortcut: 'I', icon: Crosshair },
} as const

export type Tool = keyof typeof tools

export const brush = { min: 1, max: 32, initial: 8 } as const

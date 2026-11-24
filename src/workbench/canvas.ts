export const worldSize = { width: 512, height: 288 } as const

export interface Cell {
  x: number
  y: number
}

export function toCell(
  x: number,
  y: number,
  bounds: { left: number; top: number; width: number; height: number },
): Cell | null {
  const column = (x - bounds.left) / bounds.width
  const row = (y - bounds.top) / bounds.height
  if (!(column >= 0 && column < 1 && row >= 0 && row < 1)) return null

  return {
    x: Math.floor(column * worldSize.width),
    y: Math.floor(row * worldSize.height),
  }
}

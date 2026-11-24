import type { Cell, CellState, World, WorldSnapshot } from '../engine/world'

export interface Region { left: number; top: number; width: number; height: number }
export interface ClipboardRegion { width: number; height: number; cells: CellState[] }

export function regionBetween(from: Cell, to: Cell): Region {
  return { left: Math.min(from.x, to.x), top: Math.min(from.y, to.y), width: Math.abs(from.x - to.x) + 1, height: Math.abs(from.y - to.y) + 1 }
}

export function copyRegion(world: World, region: Region): ClipboardRegion {
  const cells: CellState[] = []
  for (let y = 0; y < region.height; y++) {
    for (let x = 0; x < region.width; x++) cells.push(world.cellState(region.left + x, region.top + y)!)
  }
  return { width: region.width, height: region.height, cells }
}

export function pasteRegion(world: World, origin: Cell, region: ClipboardRegion) {
  for (let y = 0; y < region.height && y + origin.y < world.height; y++) {
    for (let x = 0; x < region.width && x + origin.x < world.width; x++) {
      world.placeCell(origin.x + x, origin.y + y, region.cells[y * region.width + x]!)
    }
  }
}

export const historyLimit = 6
export class EditHistory {
  private readonly undoStack: WorldSnapshot[] = []
  private readonly redoStack: WorldSnapshot[] = []
  get canUndo() { return this.undoStack.length > 0 }
  get canRedo() { return this.redoStack.length > 0 }

  remember(state: WorldSnapshot) {
    this.undoStack.push(state)
    if (this.undoStack.length > historyLimit) this.undoStack.shift()
    this.redoStack.length = 0
  }

  undo(world: World) {
    const destination = this.undoStack.pop()
    if (!destination) return
    this.redoStack.push(world.snapshot())
    world.restore(destination)
  }

  redo(world: World) {
    const destination = this.redoStack.pop()
    if (!destination) return
    this.undoStack.push(world.snapshot())
    world.restore(destination)
  }

  clear() {
    this.undoStack.length = 0
    this.redoStack.length = 0
  }
}

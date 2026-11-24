import { MaterialId as M } from './materials'

export const saltCapacity = 1024

export function isAqueous(material: number) {
  return material === M.Water || material === M.Saltwater
}

export function initialSalt(material: number) {
  return material === M.Salt || material === M.Saltwater ? saltCapacity : 0
}

export function diffuseSalt(
  cells: Uint8Array,
  salt: Uint16Array,
  stirredUntil: Uint32Array,
  width: number,
  tick: number,
  becomeBrine: (index: number) => void,
) {
  let changed = false

  function exchange(a: number, b: number) {
    const from = salt[a]!
    const to = salt[b]!
    const difference = from - to
    if (Math.abs(difference) < 2 || !isAqueous(cells[a]!) || !isAqueous(cells[b]!)) return

    const stirred = stirredUntil[a]! >= tick || stirredUntil[b]! >= tick
    const magnitude = Math.max(1, Math.floor(Math.abs(difference) * (stirred ? 0.44 : 0.24)))
    const transfer = Math.sign(difference) * magnitude
    if (from === 0) becomeBrine(a)
    if (to === 0) becomeBrine(b)
    salt[a] = from - transfer
    salt[b] = to + transfer
    changed = true
  }

  // Alternate sweep direction so repeated in-place exchanges do not favor one side.
  const direction = tick & 2 ? 1 : -1
  const start = direction === 1 ? 0 : cells.length - 1
  const end = direction === 1 ? cells.length : -1
  for (let index = start; index !== end; index += direction) {
    if (!isAqueous(cells[index]!)) continue
    const x = index % width
    const beside = index + direction
    const adjacentRow = index + direction * width
    if (x + direction >= 0 && x + direction < width) exchange(index, beside)
    if (adjacentRow >= 0 && adjacentRow < cells.length) exchange(index, adjacentRow)
  }
  return changed
}

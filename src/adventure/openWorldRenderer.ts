import {
  biomeInfo,
  fogCellSize,
  fogCols,
  fogRows,
  homeBuildings,
  resourceMeta,
  resourceNodes,
  worldHeight,
  worldPois,
  worldWidth,
} from './openWorldData'
import type { OpenWorldSave } from './openWorldState'

export interface OpenWorldRenderState {
  playerX: number
  playerY: number
  facingX: number
  facingY: number
  walking: boolean
  stepPhase: number
  save: OpenWorldSave
  nearbyId: string | null
}

function drawRoundedRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function renderOpenWorld(
  c: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: OpenWorldRenderState,
) {
  const { playerX, playerY, save, nearbyId } = state
  const camX = Math.max(0, Math.min(worldWidth - viewW, playerX - viewW / 2))
  const camY = Math.max(0, Math.min(worldHeight - viewH, playerY - viewH / 2))

  c.save()
  c.clearRect(0, 0, viewW, viewH)
  c.translate(-Math.round(camX), -Math.round(camY))

  // 1. Five seamless biome grounds
  c.fillStyle = biomeInfo.math.ground
  c.fillRect(0, 0, worldWidth, 650)

  c.fillStyle = biomeInfo.chemistry.ground
  c.fillRect(0, 1150, worldWidth, worldHeight - 1150)

  c.fillStyle = biomeInfo.ruins.ground
  c.fillRect(0, 650, 900, 500)

  c.fillStyle = biomeInfo.physics.ground
  c.fillRect(1500, 650, worldWidth - 1500, 500)

  c.fillStyle = biomeInfo.home.ground
  c.fillRect(900, 650, 600, 500)

  // Subtle biome terrain decorations (deterministic)
  for (let i = 0; i < 180; i++) {
    const h = Math.imul(i + 37, 0x9e3779b1) >>> 0
    const tx = 40 + ((h >>> 16) % (worldWidth - 80))
    const ty = 40 + ((h & 0xffff) % (worldHeight - 80))
    if (tx < camX - 60 || tx > camX + viewW + 60 || ty < camY - 60 || ty > camY + viewH + 60) continue
    if (ty < 640) {
      c.fillStyle = '#253f57'
      c.fillRect(tx, ty, 14, 14)
      c.fillStyle = '#538ca6'
      c.fillRect(tx + 5, ty + 5, 4, 4)
    } else if (ty > 1160) {
      c.fillStyle = '#28564d'
      drawRoundedRect(c, tx - 14, ty - 8, 28, 16, 8)
    } else if (tx > 1510) {
      c.fillStyle = i % 3 === 0 ? '#5c3128' : '#433332'
      c.fillRect(tx, ty, 18, 10)
    } else if (tx < 890) {
      c.fillStyle = '#283847'
      c.fillRect(tx, ty, 20, 12)
    } else {
      c.fillStyle = '#314f4c'
      c.fillRect(tx, ty, 12, 6)
    }
  }

  // Main cross paths radiating from Home Base (1200, 900)
  c.strokeStyle = '#3b5258'
  c.lineWidth = 26
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(1200, 220)
  c.lineTo(1200, 1600)
  c.moveTo(260, 900)
  c.lineTo(2050, 900)
  c.stroke()

  c.strokeStyle = '#4c676d'
  c.lineWidth = 4
  c.setLineDash([12, 16])
  c.beginPath()
  c.moveTo(1200, 220)
  c.lineTo(1200, 1600)
  c.moveTo(260, 900)
  c.lineTo(2050, 900)
  c.stroke()
  c.setLineDash([])

  // Home courtyard circle
  c.fillStyle = '#2d4548'
  c.beginPath()
  c.arc(1200, 900, 125, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#6f8d88'
  c.lineWidth = 2
  c.stroke()

  // 2. Built home facilities around (1200, 900)
  for (const b of homeBuildings) {
    if (!save.buildings.includes(b.id)) continue
    const bx = 1200 + b.offsetX
    const by = 900 + b.offsetY
    if (b.id === 'b-aether') {
      const aura = c.createRadialGradient(bx, by, 4, bx, by, 60)
      aura.addColorStop(0, '#8cfaf088')
      aura.addColorStop(1, '#8cfaf000')
      c.fillStyle = aura
      c.fillRect(bx - 60, by - 60, 120, 120)
    }
    c.fillStyle = '#14242d'
    drawRoundedRect(c, bx - 16, by - 14, 32, 28, 6)
    c.fillStyle = b.color
    drawRoundedRect(c, bx - 11, by - 9, 22, 18, 4)
    c.fillStyle = '#e7f4f4'
    c.font = '10px sans-serif'
    c.textAlign = 'center'
    c.fillText(b.name, bx, by + 24)
  }

  // 3. Natural resource nodes
  const harvestedSet = new Set(save.harvested)
  for (const node of resourceNodes) {
    if (node.x < camX - 50 || node.x > camX + viewW + 50 || node.y < camY - 50 || node.y > camY + viewH + 50) continue
    const meta = resourceMeta[node.resource]
    const taken = harvestedSet.has(node.id)
    const active = nearbyId === node.id

    c.fillStyle = taken ? '#2b3940' : '#13222b'
    c.beginPath()
    c.arc(node.x, node.y, 14, 0, Math.PI * 2)
    c.fill()

    if (!taken) {
      c.fillStyle = meta.color
      c.beginPath()
      c.moveTo(node.x, node.y - 10)
      c.lineTo(node.x + 9, node.y + 4)
      c.lineTo(node.x - 9, node.y + 4)
      c.closePath()
      c.fill()
    }
    if (active) {
      c.strokeStyle = '#f2d399'
      c.lineWidth = 2
      c.beginPath()
      c.arc(node.x, node.y, 19, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = taken ? '#7c949e' : '#dbe9ed'
    c.font = '11px sans-serif'
    c.textAlign = 'center'
    c.fillText(taken ? `${meta.name}（已采）` : meta.name, node.x, node.y + 26)
  }

  // 4. World POIs (Home, Stations, Lore)
  const repairedSet = new Set(save.repaired)
  const loreSet = new Set(save.loreRead)
  for (const poi of worldPois) {
    if (poi.x < camX - 80 || poi.x > camX + viewW + 80 || poi.y < camY - 80 || poi.y > camY + viewH + 80) continue
    const isHome = poi.kind === 'home'
    const isLore = poi.kind === 'lore'
    const done = isLore ? loreSet.has(poi.id) : repairedSet.has(poi.id)
    const active = nearbyId === poi.id
    const accent = isHome ? '#eac69a' : done ? '#84f2c3' : biomeInfo[poi.biome].color

    if (done || isHome) {
      const glow = c.createRadialGradient(poi.x, poi.y, 6, poi.x, poi.y, isHome ? 54 : 38)
      glow.addColorStop(0, `${accent}44`)
      glow.addColorStop(1, `${accent}00`)
      c.fillStyle = glow
      c.beginPath()
      c.arc(poi.x, poi.y, isHome ? 54 : 38, 0, Math.PI * 2)
      c.fill()
    }

    const w = isHome ? 56 : isLore ? 28 : 42
    const h = isHome ? 44 : isLore ? 28 : 34
    c.fillStyle = '#122029'
    drawRoundedRect(c, poi.x - w / 2, poi.y - h / 2, w, h, 8)
    c.strokeStyle = active ? '#fff0c2' : accent
    c.lineWidth = active ? 3 : 2
    c.stroke()

    c.fillStyle = accent
    c.font = 'bold 12px sans-serif'
    c.textAlign = 'center'
    c.fillText(isHome ? '自宅' : isLore ? '碑' : done ? '✓' : '⚙', poi.x, poi.y + 4)

    c.fillStyle = '#eef5f4'
    c.font = '12px sans-serif'
    c.fillText(poi.name, poi.x, poi.y + h / 2 + 16)
  }

  // 5. Top-down Player Avatar
  const bob = state.walking ? Math.sin(state.stepPhase * 12) * 2 : 0
  c.fillStyle = '#08121a99'
  c.beginPath()
  c.ellipse(playerX, playerY + 11, 11, 5, 0, 0, Math.PI * 2)
  c.fill()

  c.fillStyle = '#253c4c'
  c.beginPath()
  c.arc(playerX, playerY + bob, 11, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#dfae74'
  c.beginPath()
  c.arc(playerX, playerY - 3 + bob, 7.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#f4d8a5'
  c.beginPath()
  c.arc(playerX + state.facingX * 2, playerY - 5 + bob + state.facingY * 1.5, 5, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#ffffffcc'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(playerX, playerY + bob, 12.5, 0, Math.PI * 2)
  c.stroke()

  // 6. Fog of War
  const exploredSet = new Set(save.explored)
  const startCol = Math.max(0, Math.floor(camX / fogCellSize))
  const endCol = Math.min(fogCols - 1, Math.ceil((camX + viewW) / fogCellSize))
  const startRow = Math.max(0, Math.floor(camY / fogCellSize))
  const endRow = Math.min(fogRows - 1, Math.ceil((camY + viewH) / fogCellSize))

  c.fillStyle = '#09121ae6'
  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      if (!exploredSet.has(`${col},${row}`)) {
        c.fillRect(col * fogCellSize, row * fogCellSize, fogCellSize + 1, fogCellSize + 1)
      }
    }
  }

  c.restore()

  // 7. HUD Minimap (top-right corner)
  const mmW = 144
  const mmH = 108
  const mmX = viewW - mmW - 12
  const mmY = 12
  const sx = mmW / worldWidth
  const sy = mmH / worldHeight

  c.save()
  c.fillStyle = '#0a141dd9'
  drawRoundedRect(c, mmX - 4, mmY - 4, mmW + 8, mmH + 8, 8)
  c.strokeStyle = '#4e6b78'
  c.lineWidth = 1.5
  c.stroke()

  // Explored fog cells on minimap
  for (const key of save.explored) {
    const [colStr, rowStr] = key.split(',')
    const col = Number(colStr)
    const row = Number(rowStr)
    const cx = (col + 0.5) * fogCellSize
    const cy = (row + 0.5) * fogCellSize
    const color = cy < 650 ? '#27465e' : cy > 1150 ? '#275247' : cx > 1500 ? '#503630' : cx < 900 ? '#2b3b52' : '#355457'
    c.fillStyle = color
    c.fillRect(mmX + col * fogCellSize * sx, mmY + row * fogCellSize * sy, fogCellSize * sx + 0.6, fogCellSize * sy + 0.6)
  }

  // Discovered POIs on minimap
  for (const poi of worldPois) {
    const col = Math.floor(poi.x / fogCellSize)
    const row = Math.floor(poi.y / fogCellSize)
    if (!exploredSet.has(`${col},${row}`) && poi.kind !== 'home') continue
    c.fillStyle = poi.kind === 'home' ? '#f6d699' : repairedSet.has(poi.id) ? '#7cf0c0' : biomeInfo[poi.biome].color
    c.fillRect(mmX + poi.x * sx - 2, mmY + poi.y * sy - 2, 4, 4)
  }

  // Player dot on minimap
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(mmX + playerX * sx, mmY + playerY * sy, 3.2, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

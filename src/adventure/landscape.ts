import { mapHeight, mapWidth } from './progress'
import { cavePlaces } from './caveProgress'

const floor = 172
type Context = CanvasRenderingContext2D

function block(c: Context, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

function polygon(c: Context, color: string, points: readonly [number, number][]) {
  c.fillStyle = color
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fill()
}

function ridge(c: Context, color: string, level: number, scale: number, seed: number) {
  for (let x = 0; x < mapWidth; x += 3) {
    const elevation = Math.sin((x + seed) * 0.017) * 0.49 + Math.sin((x - seed) * 0.041) * 0.18 + Math.sin(x * 0.071 + seed) * 0.09
    const y = Math.round(level + elevation * scale)
    block(c, color, x, y, 3, floor - y)
  }
}

function pine(c: Context, x: number, y: number, height: number, color: string) {
  block(c, '#1a303b', x - 1, y - height / 2, 3, height / 2)
  for (let row = 0; row < 3; row++) {
    const size = height * (0.43 + row * 0.084)
    const top = y - height + row * height * 0.2
    polygon(c, color, [[x, top], [x - size / 2, top + height * 0.43], [x + size / 2, top + height * 0.43]])
  }
}

function station(c: Context) {
  block(c, '#182832', 38, 119, 100, 54)
  block(c, '#283d48', 43, 117, 91, 52)
  block(c, '#395965', 45, 126, 87, 27)
  block(c, '#102631', 38, 118, 99, 5)
  block(c, '#aa7654', 40, 115, 95, 3)
  polygon(c, '#486575', [[36, 115], [49, 103], [121, 103], [138, 115]])
  block(c, '#759097', 49, 104, 66, 2)
  block(c, '#202e3c', 54, 88, 8, 16)
  block(c, '#536d79', 52, 86, 12, 3)
  for (const x of [54, 70, 109]) {
    block(c, '#1a303b', x, 131, 13, 17)
    block(c, '#e2ae6d', x + 2, 133, 9, 10)
    block(c, '#9c775a', x + 2, 140, 9, 3)
    block(c, '#395965', x + 6, 133, 1, 10)
  }
  block(c, '#1c2c37', 88, 138, 17, 34)
  block(c, '#49636b', 91, 140, 11, 30)
  block(c, '#e1af75', 99, 156, 2, 3)
  block(c, '#7e999b', 87, 170, 20, 2)
  block(c, '#172a35', 72, 110, 31, 8)
  block(c, '#97ccbf', 84, 112, 7, 3)
  block(c, '#9b785a', 49, 159, 10, 12)
  block(c, '#8e694f', 61, 163, 9, 8)
  block(c, '#6c8b83', 50, 160, 8, 2)
}

function cavern(c: Context, powered: boolean, open: boolean) {
  polygon(c, '#293c4d', [[445, 172], [453, 150], [466, 135], [478, 114], [485, 104], [518, 103], [530, 116], [541, 140], [557, 155], [566, 172]])
  polygon(c, '#3d5360', [[459, 139], [478, 114], [485, 104], [513, 103], [526, 116], [501, 111], [484, 126], [474, 145]])
  polygon(c, '#223543', [[522, 115], [537, 133], [542, 153], [559, 165], [552, 172], [523, 172]])
  polygon(c, '#101d29', [[478, 172], [478, 150], [488, 137], [509, 137], [521, 149], [521, 172]])
  block(c, '#809381', 487, 136, 23, 2)
  for (let y = 151; y < 170 && !open; y += 5) block(c, '#4c606b', 482, y, 36, 2)
  block(c, powered ? '#84ebbd' : '#cf8c68', 497, 140, 5, 3)
  if (open) block(c, '#40766f', 488, 169, 23, 2)
}

export function paintTerrain(c: Context, cavePowered: boolean, caveOpen: boolean) {
  const sky = c.createLinearGradient(0, 0, 0, 170)
  sky.addColorStop(0, '#152b48')
  sky.addColorStop(0.64, '#54738a')
  sky.addColorStop(1, '#d0a48d')
  c.fillStyle = sky
  c.fillRect(0, 0, mapWidth, mapHeight)
  polygon(c, '#f1c89e', [[409, 29], [426, 29], [433, 36], [433, 52], [426, 58], [409, 58], [402, 51], [402, 36]])
  for (const [x, y, w] of [[25, 40, 41], [159, 55, 71], [269, 35, 37], [360, 67, 44], [473, 48, 72]] as const) {
    block(c, '#8c97a1', x, y, w, 2)
    block(c, '#a2a4a6', x + 8, y - 2, w - 19, 1)
  }
  ridge(c, '#718391', 116, 32, 48)
  ridge(c, '#506879', 134, 43, 5)
  ridge(c, '#3a5663', 151, 20, 108)
  for (let x = 12; x < mapWidth; x += 11) {
    const varied = (x * 1291) % 23
    pine(c, x, floor - (x * 43) % 13, 13 + varied, x % 3 === 0 ? '#3c5c65' : '#314c58')
  }
  block(c, '#223b41', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#486451', 0, floor, mapWidth, 4)
  block(c, '#69826a', 0, floor, mapWidth, 1)
  for (let i = 0; i < 335; i++) {
    const scattered = Math.imul(i + 41, 0x9e3779b1) >>> 0
    const x = (scattered >>> 16) % mapWidth
    const y = floor + 2 + ((scattered & 0xffff) % (mapHeight - floor - 3))
    block(c, ['#38514e', '#2c4649', '#4a6258', '#293f46'][i % 4]!, x, y, 2 + i % 5, 1 + i % 2)
  }
  station(c)
  cavern(c, cavePowered, caveOpen)
  polygon(c, '#294a4d', [[245, 172], [269, 165], [365, 165], [392, 174], [371, 186], [271, 186]])
  polygon(c, '#508a82', [[259, 171], [278, 166], [359, 166], [378, 173], [361, 182], [278, 182]])
  for (let i = 0; i < 11; i++) {
    block(c, i % 2 === 0 ? '#83af96' : '#619f94', 274 + i * 8, 169 + (i * 11) % 10, 9 + i % 5, 1)
  }
  for (const x of [18, 147, 175, 224, 253, 382, 406, 433, 548, 569]) {
    block(c, '#7e9372', x, floor - 4, 2, 5)
    block(c, '#506c5d', x + 3, floor - 6, 2, 7)
    block(c, '#586e68', x + 7, floor - 2, 6, 2)
  }
}

export function paintAvatar(c: Context, x: number, facing: -1 | 1, walking: boolean, wet: boolean, lift: number) {
  const ground = wet ? floor + 5 : floor
  const foot = ground - lift
  const gait = walking ? Math.floor(x / 5) % 2 : 0
  block(c, '#172c39', x - 8, ground, 16, 2)
  block(c, '#0f1f2b', x - 5, foot - 7 + gait, 4, 7 - gait)
  block(c, '#0f1f2b', x + 2, foot - 7, 4, 7 - gait)
  block(c, '#243a4c', x - 6, foot - 15, 12, 9)
  block(c, '#c27c51', x - 5, foot - 15, 10, 7)
  block(c, '#dfae74', x - 5, foot - 21, 10, 7)
  block(c, '#dbc38f', x - 6, foot - 23, 12, 5)
  block(c, '#f4d8a5', x - 4, foot - 23, 8, 2)
  block(c, '#243745', x + facing * 3, foot - 17, 2, 2)
  block(c, '#eee2af', x - facing * 7, foot - 13, 3, 7)
}

export function paintWaypoint(c: Context, x: number, y: number) {
  polygon(c, '#eecc9b', [[x, y], [x + 4, y + 4], [x, y + 8], [x - 4, y + 4]])
  block(c, '#f6e7bd', x, y + 3, 1, 2)
}

export function paintCave(c: Context, mined: boolean, bareCoal: boolean, gateOpen: boolean) {
  const depth = c.createLinearGradient(0, 4, 0, 175)
  depth.addColorStop(0, '#12202c')
  depth.addColorStop(1, '#302d37')
  c.fillStyle = depth
  c.fillRect(0, 0, mapWidth, mapHeight)
  polygon(c, '#263542', [[0, 0], [126, 0], [87, 43], [44, 68], [28, 129], [0, 148]])
  polygon(c, '#425463', [[0, 83], [31, 66], [55, 49], [78, 52], [96, 90], [89, 172], [0, 172]])
  polygon(c, '#608297', [[21, 172], [36, 125], [51, 95], [70, 94], [77, 125], [76, 172]])
  polygon(c, '#94b1b6', [[33, 172], [44, 134], [57, 108], [66, 109], [66, 172]])
  for (let x = 22; x < 66; x += 9) block(c, '#73878c', x, 169 - Math.floor(x / 10), 12, 3)

  for (let x = 95; x < mapWidth; x += 4) {
    const height = 42 + Math.round(14 * Math.sin(x * 0.031) + 8 * Math.sin(x * 0.075))
    const peak = height + (x * 37) % 11
    block(c, '#242b38', x, 0, 4, peak)
    block(c, '#3d3b46', x, peak - 7, 4, 2)
  }
  for (const [x, y, w, h] of [[108, 104, 92, 68], [211, 123, 95, 49], [324, 91, 124, 81], [449, 115, 127, 57]] as const) {
    polygon(c, '#343744', [[x, 172], [x + 8, y + 17], [x + 29, y], [x + w - 23, y + 7], [x + w, y + 25], [x + w, 172]])
    polygon(c, '#42424c', [[x + 8, y + 17], [x + 29, y], [x + w - 23, y + 7], [x + w - 10, y + 16], [x + 29, y + 10]])
    for (let j = 0; j < 11; j++) block(c, '#4b4950', x + 13 + (j * 29) % (w - 17), y + 24 + (j * 13) % (h - 25), 4 + j % 7, 1)
  }
  for (const x of [104, 232, 335, 460]) {
    block(c, '#232631', x - 2, 82, 10, 90)
    block(c, '#514439', x, 79, 7, 93)
    block(c, '#74604e', x, 79, 2, 93)
    block(c, '#55483b', x - 13, 78, 35, 5)
    const lamp = c.createRadialGradient(x + 7, 120, 0, x + 7, 120, 40)
    lamp.addColorStop(0, '#dc8c3866')
    lamp.addColorStop(1, '#dc8c3800')
    c.fillStyle = lamp
    c.fillRect(x - 33, 80, 80, 80)
    block(c, '#b7774c', x + 6, 116, 7, 8)
    block(c, '#ffd48a', x + 8, 117, 3, 5)
  }
  for (let i = 0; i < 18; i++) {
    const x = cavePlaces.ore.x - 18 + (i * 17) % 37
    const y = 130 + (i * 13) % 32
    block(c, mined ? '#3d5153' : i % 3 ? '#78a491' : '#cf9c70', x, y, 3 + i % 5, 2)
  }
  for (let i = 0; i < 16; i++) {
    const x = cavePlaces.coal.x - 19 + (i * 19) % 38
    const y = 137 + (i * 11) % 27
    block(c, bareCoal ? '#3b3943' : i % 3 ? '#171e2b' : '#5c5b68', x, y, 4 + i % 5, 3)
  }
  block(c, '#212a34', 361, 142, 53, 30)
  block(c, '#5e5a5c', 365, 133, 42, 7)
  block(c, '#8d6656', 363, 146, 49, 4)
  block(c, '#352b31', 377, 145, 18, 16)
  block(c, '#b66b4b', 382, 155, 10, 4)
  block(c, '#546272', 400, 113, 7, 22)
  block(c, '#686573', 397, 112, 13, 3)
  block(c, '#785a50', 489, 143, 14, 29)
  block(c, gateOpen ? '#85c79c' : '#a85e52', 492, 145, 8, 4)
  block(c, '#171d2a', 517, 111, 36, 61)
  if (!gateOpen) {
    for (let y = 117; y < 168; y += 8) block(c, '#595865', 517, y, 36, 3)
  }
  block(c, '#302c38', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#656061', 0, floor, mapWidth, 2)
  for (let i = 0; i < 304; i++) {
    const scattered = Math.imul(i + 71, 0x9e3779b1) >>> 0
    block(c, i % 2 === 0 ? '#423e45' : '#4e4649', (scattered >>> 16) % mapWidth, 175 + (scattered & 0xffff) % 54, 2 + i % 8, 1 + i % 2)
  }
  for (let x = 443; x < mapWidth; x += 11) block(c, '#78634f', x, 175, 5, 3)
  block(c, '#94908b', 443, 173, 133, 1)
  block(c, '#797985', 443, 178, 133, 1)
}

export function paintCore(c: Context, crystalTaken: boolean, charged: boolean, activated: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 174)
  bg.addColorStop(0, '#0a1622')
  bg.addColorStop(0.65, '#152c3b')
  bg.addColorStop(1, '#1d3947')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  for (let x = 18; x < mapWidth; x += 96) {
    block(c, '#122533', x, 16, 74, 156)
    block(c, '#294858', x + 74, 16, 8, 156)
    block(c, '#3d6373', x + 76, 16, 2, 156)
    block(c, '#1c3747', x + 8, 42, 58, 3)
  }

  // Overhead cooling conduit fed by the ruins water system
  block(c, '#345767', 0, 26, mapWidth, 7)
  block(c, '#58899c', 0, 27, mapWidth, 2)
  for (let x = 36; x < mapWidth; x += 72) {
    block(c, '#496e7d', x, 24, 6, 11)
  }

  // Floor
  block(c, '#0e1923', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#587885', 0, floor, mapWidth, 3)
  for (let x = 8; x < mapWidth; x += 22) {
    block(c, '#263f4c', x, 181, 12, 2)
  }

  // Left entrance back to ruins (x ~ 56)
  block(c, '#4a626c', 26, 86, 58, 86)
  block(c, '#0c1721', 33, 93, 44, 79)
  block(c, '#5fa5a8', 38, 162, 34, 3)

  // Catalytic crystal vein (x ~ 168)
  polygon(c, '#1e3744', [[138, 172], [148, 134], [174, 126], [198, 146], [204, 172]])
  const crystalColor = crystalTaken ? '#365864' : '#7ae8db'
  const crystalShade = crystalTaken ? '#28434e' : '#3ea8a6'
  polygon(c, crystalShade, [[154, 156], [160, 131], [168, 156]])
  polygon(c, crystalColor, [[165, 158], [172, 124], [180, 158]])
  polygon(c, crystalShade, [[177, 160], [185, 137], [192, 160]])
  if (!crystalTaken) {
    const glow = c.createRadialGradient(172, 140, 2, 172, 140, 34)
    glow.addColorStop(0, '#7ae8db55')
    glow.addColorStop(1, '#7ae8db00')
    c.fillStyle = glow
    c.fillRect(136, 104, 72, 72)
  }

  // Pulse relay console (x ~ 296)
  block(c, '#233b48', 262, 132, 68, 40)
  block(c, '#4e6f7d', 266, 126, 60, 6)
  block(c, '#10202b', 272, 138, 48, 18)
  block(c, charged ? '#7ef0c2' : '#74b8c7', 276, 142, 40, 4)
  block(c, charged ? '#f2cf88' : '#3a6270', 276, 149, 26, 3)
  block(c, '#4e6f7d', 292, 108, 8, 18)
  block(c, charged ? '#89f0c8' : '#cf9268', 294, 104, 4, 4)

  // Aether core pillar (x ~ 428)
  block(c, '#314c5a', 394, 154, 68, 18)
  block(c, '#4f7282', 402, 144, 52, 10)
  block(c, '#314c5a', 402, 40, 52, 14)
  block(c, '#142734', 410, 54, 36, 90)
  if (activated) {
    const aura = c.createRadialGradient(428, 98, 4, 428, 98, 88)
    aura.addColorStop(0, '#8ff7eeaa')
    aura.addColorStop(0.5, '#46c7d944')
    aura.addColorStop(1, '#46c7d900')
    c.fillStyle = aura
    c.fillRect(338, 10, 180, 166)
    block(c, '#8bf7eb', 418, 56, 20, 86)
    block(c, '#e8fffb', 424, 56, 8, 86)
  } else if (charged) {
    block(c, '#499cb0', 418, 86, 20, 56)
    block(c, '#8be0e8', 424, 92, 8, 50)
  } else {
    block(c, '#254250', 418, 114, 20, 28)
  }
  for (const y of [68, 98, 128]) {
    block(c, '#638594', 406, y, 44, 3)
  }

  // Archive terminal (x ~ 520)
  block(c, '#2d4452', 502, 134, 36, 38)
  block(c, '#587482', 506, 128, 28, 6)
  block(c, '#122430', 508, 139, 24, 14)
  block(c, '#e9c88a', 512, 143, 14, 2)
  block(c, '#95cbd1', 512, 147, 10, 2)
}

export function paintObservatory(c: Context, linearDone: boolean, waveDone: boolean) {
  const sky = c.createLinearGradient(0, 0, 0, 172)
  sky.addColorStop(0, '#0a1628')
  sky.addColorStop(0.65, '#19324a')
  sky.addColorStop(1, '#2d5064')
  c.fillStyle = sky
  c.fillRect(0, 0, mapWidth, mapHeight)

  // Starfield
  for (let i = 0; i < 42; i++) {
    const h = Math.imul(i + 17, 0x9e3779b1) >>> 0
    block(c, i % 3 === 0 ? '#a8f0ea' : '#dcecf5', (h >>> 16) % mapWidth, 10 + ((h & 0xffff) % 85), 2, 2)
  }
  ridge(c, '#1d3647', 132, 24, 19)
  ridge(c, '#152a38', 148, 16, 77)

  // Observatory platform floor
  block(c, '#12202c', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#5d8494', 0, floor, mapWidth, 3)
  for (let x = 12; x < mapWidth; x += 28) block(c, '#294352', x, 182, 14, 2)

  // Left return arch (x ~ 56)
  block(c, '#476574', 28, 92, 54, 80)
  block(c, '#0d1a24', 34, 98, 42, 74)

  // Linear calibration stand (x ~ 210)
  block(c, '#253f4e', 176, 134, 68, 38)
  block(c, '#527c8d', 180, 128, 60, 6)
  block(c, '#0f202c', 186, 139, 48, 18)
  block(c, linearDone ? '#7ef0c2' : '#74b8d0', 190, 145, 38, 3)
  block(c, '#618a9b', 208, 104, 4, 24)
  block(c, linearDone ? '#8cf5cb' : '#e6b873', 206, 100, 8, 5)

  // Harmonic wave dish (x ~ 370)
  block(c, '#253f4e', 338, 136, 64, 36)
  polygon(c, '#4f7a8b', [[350, 136], [370, 96], [390, 136]])
  polygon(c, waveDone ? '#7cf0d4' : '#78b8cc', [[357, 114], [370, 98], [383, 114]])
  block(c, '#11222e', 348, 144, 44, 14)
  block(c, waveDone ? '#7ef0c2' : '#eac588', 354, 149, 32, 3)

  // Right gate to Logic Relay (x ~ 518)
  const open = linearDone && waveDone
  block(c, '#4f7382', 490, 86, 56, 86)
  block(c, open ? '#102834' : '#2d424e', 496, 92, 44, 80)
  block(c, open ? '#7cf0d4' : '#c98866', 506, 98, 24, 4)
}

export function paintLogicRelay(c: Context, gatesDone: boolean, binaryDone: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 172)
  bg.addColorStop(0, '#0d1824')
  bg.addColorStop(1, '#1c3140')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  for (let x = 20; x < mapWidth; x += 88) {
    block(c, '#162836', x, 24, 68, 148)
    block(c, '#2d4a5c', x + 68, 24, 6, 148)
    for (let y = 44; y < 110; y += 16) {
      block(c, '#243f50', x + 10, y, 48, 8)
      block(c, (x + y) % 3 === 0 ? '#6ee7d8' : '#4a7080', x + 14, y + 2, 6, 4)
    }
  }

  block(c, '#0e1922', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#58808f', 0, floor, mapWidth, 3)

  // Left return door (x ~ 56)
  block(c, '#496370', 28, 92, 54, 80)
  block(c, '#0c161f', 34, 98, 42, 74)

  // Logic gate rack (x ~ 215)
  block(c, '#223846', 180, 114, 70, 58)
  block(c, '#10202b', 188, 122, 54, 24)
  block(c, gatesDone ? '#7ef0c2' : '#78bed4', 194, 128, 18, 4)
  block(c, gatesDone ? '#7ef0c2' : '#eab974', 218, 128, 18, 4)
  block(c, gatesDone ? '#7ef0c2' : '#4b6e7d', 206, 138, 18, 4)

  // Binary encoder console (x ~ 372)
  block(c, '#223846', 336, 118, 72, 54)
  for (let i = 0; i < 4; i++) {
    block(c, binaryDone ? '#7cf0d4' : '#486b7a', 346 + i * 14, 128, 9, 14)
  }
  block(c, '#10202b', 346, 148, 52, 12)

  // Right gate to Scheduler Hub (x ~ 518)
  const open = gatesDone && binaryDone
  block(c, '#4e7484', 490, 86, 56, 86)
  block(c, open ? '#102834' : '#2d424e', 496, 92, 44, 80)
  block(c, open ? '#7cf0d4' : '#c98866', 506, 98, 24, 4)
}

export function paintSchedulerHub(c: Context, graphDone: boolean, recurrenceDone: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 172)
  bg.addColorStop(0, '#091420')
  bg.addColorStop(1, '#173242')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  for (let x = 24; x < mapWidth; x += 104) {
    block(c, '#122636', x, 18, 80, 154)
    block(c, '#2d5366', x + 80, 18, 7, 154)
  }

  // Overhead data bus
  block(c, '#2b5364', 0, 32, mapWidth, 6)
  block(c, graphDone && recurrenceDone ? '#7ef5dc' : '#58a8ba', 0, 34, mapWidth, 2)

  block(c, '#0c1721', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#5e8b9a', 0, floor, mapWidth, 3)

  // Left return door (x ~ 56)
  block(c, '#4a6875', 28, 92, 54, 80)
  block(c, '#0b151e', 34, 98, 42, 74)

  // Network graph table (x ~ 205)
  block(c, '#1f3948', 168, 126, 74, 46)
  block(c, '#10212d', 176, 132, 58, 22)
  block(c, graphDone ? '#7ef0c2' : '#70bed4', 184, 141, 42, 3)

  // Recurrence core console (x ~ 356)
  block(c, '#1f3948', 320, 114, 72, 58)
  block(c, '#10212d', 328, 122, 56, 26)
  block(c, recurrenceDone ? '#82f5ce' : '#eac588', 334, 134, 44, 4)

  // Math archive podium (x ~ 504)
  block(c, '#2b4756', 486, 132, 36, 40)
  block(c, '#11222e', 492, 138, 24, 14)
  block(c, '#78e7da', 496, 143, 16, 3)
}

export function paintWetland(c: Context, densityDone: boolean, crystalDone: boolean) {
  const sky = c.createLinearGradient(0, 0, 0, 172)
  sky.addColorStop(0, '#0f2526')
  sky.addColorStop(0.65, '#1f4440')
  sky.addColorStop(1, '#3b6457')
  c.fillStyle = sky
  c.fillRect(0, 0, mapWidth, mapHeight)

  ridge(c, '#1c3b38', 128, 22, 33)
  ridge(c, '#173230', 146, 14, 91)

  // Wetland marsh floor
  block(c, '#142622', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#4f7a62', 0, floor, mapWidth, 3)
  // Saltwater & oil pools
  block(c, '#2d6864', 120, floor + 2, 140, 12)
  block(c, '#8c7648', 135, floor + 2, 70, 3)

  // Left return arch (x ~ 56)
  block(c, '#446359', 28, 92, 54, 80)
  block(c, '#0d1b18', 34, 98, 42, 74)

  // Density separator tower (x ~ 210)
  block(c, '#24423b', 180, 114, 60, 58)
  block(c, '#b3894c', 192, 122, 36, 11)
  block(c, '#3d8aa1', 192, 133, 36, 14)
  block(c, '#786a54', 192, 147, 36, 11)
  block(c, densityDone ? '#7ef0c2' : '#d6a46c', 206, 108, 8, 5)

  // Crystallization vat (x ~ 370)
  block(c, '#24423b', 338, 124, 64, 48)
  block(c, '#122723', 348, 132, 44, 24)
  block(c, crystalDone ? '#9cf7e2' : '#5f9ea3', 354, 140, 32, 12)
  block(c, crystalDone ? '#84f5c7' : '#d69d66', 366, 118, 8, 5)

  // Right gate to Greenhouse (x ~ 518)
  const open = densityDone && crystalDone
  block(c, '#4a6e61', 490, 86, 56, 86)
  block(c, open ? '#102925' : '#2b423c', 496, 92, 44, 80)
  block(c, open ? '#82f2bf' : '#c98866', 506, 98, 24, 4)
}

export function paintGreenhouse(c: Context, dilutionDone: boolean, catalysisDone: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 172)
  bg.addColorStop(0, '#0f2321')
  bg.addColorStop(1, '#21453d')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  // Glasshouse arches
  for (let x = 24; x < mapWidth; x += 92) {
    block(c, '#2d574c', x, 18, 4, 154)
    block(c, '#3b6d5f', x + 4, 18, 84, 3)
  }

  block(c, '#11211d', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#588972', 0, floor, mapWidth, 3)

  // Left return door (x ~ 56)
  block(c, '#476b5d', 28, 92, 54, 80)
  block(c, '#0c1a17', 34, 98, 42, 74)

  // Dilution rack (x ~ 215)
  block(c, '#24453c', 180, 124, 70, 48)
  for (let i = 0; i < 3; i++) {
    block(c, '#122621', 188 + i * 20, 132, 14, 24)
    block(c, dilutionDone ? '#7ef0c2' : '#58a8a8', 190 + i * 20, 142, 10, 12)
  }

  // Catalysis reactor (x ~ 372)
  block(c, '#24453c', 336, 114, 72, 58)
  block(c, '#112520', 348, 122, 48, 30)
  block(c, catalysisDone ? '#8bf7d8' : '#77b89c', 356, 130, 32, 16)

  // Right gate to Titration Lab (x ~ 518)
  const open = dilutionDone && catalysisDone
  block(c, '#4c7365', 490, 86, 56, 86)
  block(c, open ? '#102925' : '#2b423c', 496, 92, 44, 80)
  block(c, open ? '#82f2bf' : '#c98866', 506, 98, 24, 4)
}

export function paintTitrationLab(c: Context, titrationDone: boolean, balanceDone: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 172)
  bg.addColorStop(0, '#0d1e22')
  bg.addColorStop(1, '#1b3b3c')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  for (let x = 22; x < mapWidth; x += 98) {
    block(c, '#153032', x, 22, 74, 150)
    block(c, '#2f5859', x + 74, 22, 6, 150)
  }

  block(c, '#0e1d1f', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#5c8c85', 0, floor, mapWidth, 3)

  // Left return door (x ~ 56)
  block(c, '#496e6b', 28, 92, 54, 80)
  block(c, '#0c191a', 34, 98, 42, 74)

  // Titration burette stand (x ~ 205)
  block(c, '#234244', 172, 134, 66, 38)
  block(c, '#679294', 202, 92, 4, 42)
  block(c, titrationDone ? '#7ef0c2' : '#e08b6c', 194, 122, 20, 12)

  // Stoichiometry console (x ~ 356)
  block(c, '#234244', 320, 118, 72, 54)
  block(c, '#102325', 328, 126, 56, 24)
  block(c, balanceDone ? '#84f5c7' : '#eac588', 334, 136, 44, 4)

  // Chem archive podium (x ~ 504)
  block(c, '#2a4d4c', 486, 132, 36, 40)
  block(c, '#112425', 492, 138, 24, 14)
  block(c, '#82f2bf', 496, 143, 16, 3)
}

export function paintFoundry(c: Context, annealDone: boolean, distDone: boolean) {
  const bg = c.createLinearGradient(0, 0, 0, 172)
  bg.addColorStop(0, '#1f1418')
  bg.addColorStop(0.65, '#382022')
  bg.addColorStop(1, '#4c2b24')
  c.fillStyle = bg
  c.fillRect(0, 0, mapWidth, mapHeight)

  // Geothermal lava glow vents
  for (let x = 70; x < mapWidth; x += 150) {
    const glow = c.createRadialGradient(x, 145, 4, x, 145, 58)
    glow.addColorStop(0, '#e8783866')
    glow.addColorStop(1, '#e8783800')
    c.fillStyle = glow
    c.fillRect(x - 58, 86, 116, 86)
  }

  block(c, '#1c1518', 0, floor, mapWidth, mapHeight - floor)
  block(c, '#8c6550', 0, floor, mapWidth, 3)

  // Left return door (x ~ 56)
  block(c, '#6b5146', 28, 92, 54, 80)
  block(c, '#181113', 34, 98, 42, 74)

  // Glass annealing kiln (x ~ 210)
  block(c, '#47302c', 174, 112, 72, 60)
  block(c, '#221514', 184, 124, 52, 26)
  block(c, annealDone ? '#9ae8e0' : '#f0944d', 190, 130, 40, 14)

  // Power distribution panel (x ~ 362)
  block(c, '#3e3236', 326, 116, 72, 56)
  block(c, '#18171c', 334, 124, 56, 26)
  block(c, distDone ? '#84f5c7' : '#f0b86c', 340, 134, 44, 4)

  // Foundry log desk (x ~ 504)
  block(c, '#4a3832', 486, 132, 36, 40)
  block(c, '#1d1616', 492, 138, 24, 14)
  block(c, '#f0be7a', 496, 143, 16, 3)
}

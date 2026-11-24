import { mapHeight, mapWidth, places } from './progress'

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

export function paintAvatar(c: Context, x: number, facing: -1 | 1, walking: boolean) {
  const foot = x > 259 && x < 378 ? floor + 5 : floor
  const gait = walking ? Math.floor(x / 5) % 2 : 0
  block(c, '#172c39', x - 8, foot, 16, 2)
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

export function paintWaypoint(c: Context, place: keyof typeof places) {
  const x = places[place].x
  const y = place === 'station' ? 87 : place === 'pool' ? 143 : 86
  polygon(c, '#eecc9b', [[x, y], [x + 4, y + 4], [x, y + 8], [x - 4, y + 4]])
  block(c, '#f6e7bd', x, y + 3, 1, 2)
}

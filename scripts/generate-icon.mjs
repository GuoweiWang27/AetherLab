import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { writeFile } from 'node:fs/promises'
import { URL } from 'node:url'
import { deflateSync } from 'node:zlib'

// Generates a crisp 64x64 RGBA PNG-in-ICO Windows icon with zero external dependencies.
const size = 64
const raw = Buffer.alloc((size * 4 + 1) * size)

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= size || y >= size) return
  const rowStart = y * (size * 4 + 1) + 1
  const idx = rowStart + x * 4
  const alpha = a / 255
  const inv = 1 - alpha
  raw[idx] = Math.round(r * alpha + raw[idx] * inv)
  raw[idx + 1] = Math.round(g * alpha + raw[idx + 1] * inv)
  raw[idx + 2] = Math.round(b * alpha + raw[idx + 2] * inv)
  raw[idx + 3] = Math.min(255, Math.round(a + raw[idx + 3] * inv))
}

for (let y = 0; y < size; y++) {
  raw[y * (size * 4 + 1)] = 0 // PNG filter type 0
  for (let x = 0; x < size; x++) {
    const cx = x - 31.5
    const cy = y - 31.5
    // Rounded dark cyan-blue badge
    const rx = Math.max(0, Math.abs(cx) - 20)
    const ry = Math.max(0, Math.abs(cy) - 20)
    const cornerDist = Math.hypot(rx, ry)
    if (cornerDist <= 10) {
      const t = (x + y) / (size * 2)
      const border = cornerDist > 8.2
      setPixel(x, y, border ? 76 : Math.round(15 + t * 14), border ? 128 : Math.round(31 + t * 24), border ? 146 : Math.round(46 + t * 28), 255)
    }

    // Glowing Aether crystal diamond in center
    const d = Math.abs(cx) / 14 + Math.abs(cy + 2) / 19
    if (d <= 1) {
      const bright = 1 - d * 0.45
      setPixel(x, y, Math.round(115 * bright), Math.round(238 * bright), Math.round(225 * bright), 255)
    } else if (d <= 1.18) {
      setPixel(x, y, 240, 207, 140, 220)
    }

    // Subtle orbital ring
    const ringDist = Math.abs(Math.hypot(cx, cy) - 22)
    if (ringDist < 1.3 && cornerDist <= 9.5) {
      setPixel(x, y, 124, 240, 220, 150)
    }
  }
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(size, 0)
ihdr.writeUInt32BE(size, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // RGBA
ihdr[10] = 0
ihdr[11] = 0
ihdr[12] = 0

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', deflateSync(raw)),
  pngChunk('IEND', Buffer.alloc(0)),
])

// Standard ICO header + 1 entry embedding the PNG
const icoHeader = Buffer.alloc(6)
icoHeader.writeUInt16LE(0, 0)
icoHeader.writeUInt16LE(1, 2) // ICO
icoHeader.writeUInt16LE(1, 4) // 1 image

const entry = Buffer.alloc(16)
entry[0] = size
entry[1] = size
entry[2] = 0
entry[3] = 0
entry.writeUInt16LE(1, 4)
entry.writeUInt16LE(32, 6)
entry.writeUInt32LE(png.length, 8)
entry.writeUInt32LE(22, 12)

const ico = Buffer.concat([icoHeader, entry, png])
await writeFile(new URL('../public/aetherlab.ico', import.meta.url), ico)
log(`Generated public/aetherlab.ico (${ico.length} bytes).`)

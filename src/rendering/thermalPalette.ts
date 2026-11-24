import { maximumTemperature, minimumTemperature } from '../engine/thermal'

export const thermalStops = [
  { value: minimumTemperature, color: '#7460e0' },
  { value: -20, color: '#3189df' },
  { value: 20, color: '#172b3d' },
  { value: 100, color: '#329b86' },
  { value: 350, color: '#e99a45' },
  { value: 700, color: '#f4643d' },
  { value: 1150, color: '#ffd176' },
  { value: maximumTemperature, color: '#fff4ce' },
] as const

const bytes = new Uint8ClampedArray((maximumTemperature - minimumTemperature + 1) * 4)
export const thermalPixels = new Uint32Array(bytes.buffer)

for (let section = 0; section + 1 < thermalStops.length; section++) {
  const from = thermalStops[section]!
  const to = thermalStops[section + 1]!
  for (let value = from.value; value <= to.value; value++) {
    const progress = (value - from.value) / (to.value - from.value)
    const index = (value - minimumTemperature) * 4
    for (let channel = 0; channel < 3; channel++) {
      const start = 1 + channel * 2
      const low = Number.parseInt(from.color.slice(start, start + 2), 16)
      const high = Number.parseInt(to.color.slice(start, start + 2), 16)
      bytes[index + channel] = low + (high - low) * progress
    }
    bytes[index + 3] = 255
  }
}

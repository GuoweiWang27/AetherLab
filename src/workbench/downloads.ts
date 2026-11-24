export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name.replace(/[<>:"/\\|?*]/g, '_')
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function captureCanvas(canvas: HTMLCanvasElement) {
  const result = document.createElement('canvas')
  const scale = 2
  result.width = canvas.width * scale
  result.height = canvas.height * scale
  const context = result.getContext('2d')
  if (!context) throw new Error('截图不可用。')
  context.fillStyle = '#111c27'
  context.fillRect(0, 0, result.width, result.height)
  context.imageSmoothingEnabled = false
  context.drawImage(canvas, 0, 0, result.width, result.height)
  return new Promise<Blob>((resolve, reject) => result.toBlob((blob) => blob ? resolve(blob) : reject(new Error('无法生成截图。'))))
}

import { useEffect, useRef } from 'react'
import { paintDevice } from './apparatusArt'
import type { DeviceArt } from './apparatusArt'

export function DevicePicture({ art, running = false }: { art: DeviceArt; running?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (context) paintDevice(context, art, running)
  }, [art, running])
  return <canvas ref={canvas} className="device-picture" width={300} height={144} aria-hidden="true" />
}

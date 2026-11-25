import { PackageCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { apparatusSize, createApparatusRenderer } from './apparatusArt'
import { DeviceBoard } from './DeviceBoard'
import { buildSmelter, castingGoal, oreCount, smelterOutput, stepSmelter } from './smelting'

const devices = [
  { id: 'furnace', name: '炉体', slot: '炉座插槽', art: 'furnace', anchor: [26.5, 46, 30] },
  { id: 'mold', name: '铸模', slot: '冷却台插槽', art: 'mold', anchor: [73.7, 84.4, 28] },
] as const
type Part = typeof devices[number]['id']

export function SmelterDialog({ close, collect }: { close: () => void; collect: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world] = useState(buildSmelter)
  const [installed, setInstalled] = useState<Part[]>([])
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState(() => smelterOutput(world))
  const [started, setStarted] = useState(false)
  const furnace = installed.includes('furnace')
  const mold = installed.includes('mold')

  useEffect(() => { dialog.current?.showModal() }, [])

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const draw = createApparatusRenderer(surface, world, 'smelter', furnace && mold)
    draw()
    if (!running) return
    const interval = window.setInterval(() => {
      stepSmelter(world, furnace, mold)
      draw()
      const result = smelterOutput(world)
      setOutput(result)
      if (result.ready) setRunning(false)
    }, 75)
    return () => window.clearInterval(interval)
  }, [world, furnace, mold, running])

  return (
    <dialog ref={dialog} className="valley-dialog separator-dialog" aria-labelledby="smelter-title" onClose={close}>
      <header><div><span className="valley-kicker">铜矿洞穴</span><h2 id="smelter-title">铜矿熔炼台</h2></div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭熔炼台"><X /></button></form></header>
      <p>把炉体和铸模拖进下方画框，等矿样升温入模，再等铜件冷却。</p>
      <DeviceBoard devices={devices} installed={installed} onChange={setInstalled} locked={started} running={running} captions={['加热区', '铸件冷却区']}>
        <canvas ref={canvas} className="apparatus-canvas" width={apparatusSize.width * 2} height={apparatusSize.height * 2} role="img" aria-label="铜矿冶炼模拟画布" />
      </DeviceBoard>
      <div className="separator-output">
        <span>炉区 <strong>{Math.round(output.maximum)}</strong> °C</span>
        <span>已入模 <strong>{output.formed}</strong> / {oreCount}</span>
        <span>已冷却 <strong data-testid="smelter-cooled">{output.cooled}</strong> / {castingGoal}</span>
      </div>
      <p className="separator-reading" role="status">{output.ready ? '铸模里的铜件已经冷却。' : output.formed ? '铜件已入模，正在冷却。' : started ? '矿样正在升温。' : '等待装置运行。'}</p>
      <div className="valley-dialog-actions">
        <button type="button" disabled={!furnace || !mold || output.ready} onClick={() => { setStarted(true); setRunning(!running) }}>{running ? '暂停冶炼' : '开始冶炼'}</button>
        <button type="button" className="valley-primary" disabled={!output.ready} onClick={collect}><PackageCheck />收取铜件</button>
      </div>
    </dialog>
  )
}

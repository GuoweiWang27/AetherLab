import { Droplet, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reactionCatalog } from '../engine/reactionCatalog'
import { apparatusSize, createApparatusRenderer } from './apparatusArt'
import { buildSeparator, outputGoal, separatorOutput, stepSeparator } from './separation'
import { DeviceBoard } from './DeviceBoard'

const devices = [
  { id: 'heater', name: '加热器', slot: '加热槽插槽', art: 'heater', anchor: [30, 87, 23.5] },
  { id: 'condenser', name: '冷凝器', slot: '冷凝槽插槽', art: 'condenser', anchor: [72.3, 38, 30] },
] as const
type Part = typeof devices[number]['id']

export function SeparatorDialog({ close, collect }: { close: () => void; collect: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world] = useState(buildSeparator)
  const [installed, setInstalled] = useState<Part[]>([])
  const heater = installed.includes('heater')
  const condenser = installed.includes('condenser')
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState(() => separatorOutput(world))
  const [runningStep, setRunningStep] = useState(0)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const draw = createApparatusRenderer(surface, world, 'separator', heater && condenser)
    draw()
    if (!running) return
    const interval = window.setInterval(() => {
      for (let step = 0; step < 2; step++) stepSeparator(world, heater, condenser)
      draw()
      const result = separatorOutput(world)
      setOutput(result)
      setRunningStep(world.tick)
      if (result.ready) setRunning(false)
    }, 100)
    return () => window.clearInterval(interval)
  }, [world, heater, condenser, running])

  const recent = world.activity.recent(1)[0]
  return (
    <dialog ref={dialog} className="valley-dialog separator-dialog" aria-labelledby="separator-title" onClose={close}>
      <header>
        <div><span className="valley-kicker">河谷实验站</span><h2 id="separator-title">盐水分离实验</h2></div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭实验台" title="关闭实验台"><X /></button></form>
      </header>
      <p>从部件架拖进下方画框。盐留在烧瓶里，蒸汽经冷凝器进入集水槽。</p>
      <DeviceBoard devices={devices} installed={installed} onChange={setInstalled} locked={running || runningStep > 0} running={running} captions={['蒸发烧瓶', '淡水集水槽']}>
        <canvas ref={canvas} className="apparatus-canvas" width={apparatusSize.width * 2} height={apparatusSize.height * 2} role="img" aria-label="分离装置模拟画布" />
      </DeviceBoard>
      <div className="separator-output">
        <span>淡水 <strong data-testid="valley-fresh">{output.fresh}</strong> / {outputGoal}</span>
        <span>盐 <strong data-testid="valley-salt">{output.salt}</strong> / {outputGoal}</span>
        <span>模拟步 <strong>{runningStep}</strong></span>
      </div>
      <p className="separator-reading" role="status">{output.ready ? '两种产物均已达标。' : recent ? `检测到${reactionCatalog[recent.id].name}，等待产物落入槽底。` : '等待装置运行。'}</p>
      <div className="valley-dialog-actions">
        <button type="button" disabled={!heater || !condenser || output.ready} onClick={() => setRunning(!running)}>{running ? '暂停分离' : '运行装置'}</button>
        <button type="button" className="valley-primary" disabled={!output.ready} onClick={collect}><Droplet />收集淡水和盐</button>
      </div>
    </dialog>
  )
}

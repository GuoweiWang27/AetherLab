import { Droplet, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reactionCatalog } from '../engine/reactionCatalog'
import { apparatusSize, createApparatusRenderer } from './apparatusArt'
import { buildSeparator, outputGoal, separatorOutput, stepSeparator } from './separation'
import { DeviceBoard, reaches } from './DeviceBoard'
import type { DeviceLayout } from './DeviceBoard'

const devices = [
  { id: 'heater', name: '加热器', art: 'heater', width: 23.5 },
  { id: 'condenser', name: '冷凝器', art: 'condenser', width: 30 },
] as const
type Part = typeof devices[number]['id']

export function SeparatorDialog({ close, collect }: { close: () => void; collect: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world] = useState(buildSeparator)
  const [layout, setLayout] = useState<DeviceLayout<Part>>({})
  const [feedback, setFeedback] = useState('')
  const heater = reaches(layout.heater, 30, 87)
  const condenser = reaches(layout.condenser, 72.3, 38)
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState(() => separatorOutput(world))
  const [runningStep, setRunningStep] = useState(0)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const draw = createApparatusRenderer(surface, world, 'separator', heater && condenser, layout.condenser)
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
  }, [world, heater, condenser, running, layout.condenser])

  const recent = world.activity.recent(1)[0]
  return (
    <dialog ref={dialog} className="valley-dialog separator-dialog" aria-labelledby="separator-title" onClose={close}>
      <header>
        <div><span className="valley-kicker">河谷实验站</span><h2 id="separator-title">盐水分离实验</h2></div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭实验台" title="关闭实验台"><X /></button></form>
      </header>
      <p>摆放部件并试运行，从盐水中分别收集淡水和盐。</p>
      <DeviceBoard devices={devices} layout={layout} onChange={(next) => { setLayout(next); setFeedback('') }}
        locked={running || runningStep > 0} running={running} captions={['蒸发烧瓶', '淡水集水槽']}
        hint={['想一想什么需要加热，什么需要冷却。水蒸气应沿管路离开烧瓶，冷凝后流入集水槽。', '让加热器贴近烧瓶底部，把冷凝器接在通向集水槽的蒸汽管路上。']}>
        <canvas ref={canvas} className="apparatus-canvas" width={apparatusSize.width * 2} height={apparatusSize.height * 2} role="img" aria-label="分离装置模拟画布" />
      </DeviceBoard>
      <div className="separator-output">
        <span>淡水 <strong data-testid="valley-fresh">{output.fresh}</strong> / {outputGoal}</span>
        <span>盐 <strong data-testid="valley-salt">{output.salt}</strong> / {outputGoal}</span>
        <span>模拟步 <strong>{runningStep}</strong></span>
      </div>
      <p className="separator-reading" role="status">{feedback || (output.ready ? '两种产物均已达标。' : recent ? `检测到${reactionCatalog[recent.id].name}，等待产物落入槽底。` : '等待装置运行。')}</p>
      <div className="valley-dialog-actions">
        <button type="button" disabled={!Object.keys(layout).length || output.ready} onClick={() => {
          if (!heater || !condenser) {
            setFeedback(heater ? '蒸汽路径还无法把冷凝水送入集水槽。' : '烧瓶里的盐水没有得到有效加热。')
            return
          }
          setRunning(!running)
        }}>{running ? '暂停分离' : '运行装置'}</button>
        <button type="button" className="valley-primary" disabled={!output.ready} onClick={collect}><Droplet />收集淡水和盐</button>
      </div>
    </dialog>
  )
}

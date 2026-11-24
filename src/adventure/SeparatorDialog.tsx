import { Droplet, Flame, Snowflake, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reactionCatalog } from '../engine/reactionCatalog'
import { createWorldRenderer } from '../rendering/worldRenderer'
import { buildSeparator, outputGoal, separatorOutput, stepSeparator } from './separation'

export function SeparatorDialog({ close, collect }: { close: () => void; collect: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world] = useState(buildSeparator)
  const [heater, setHeater] = useState(false)
  const [condenser, setCondenser] = useState(false)
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState(() => separatorOutput(world))
  const [runningStep, setRunningStep] = useState(0)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const draw = createWorldRenderer(surface, world, 'material')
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
      <p>装好两个部件。盐留在加热槽，蒸汽经管道进入冷凝槽变成淡水。</p>
      <div className="separator-parts">
        <button type="button" disabled={heater} onClick={() => setHeater(true)}><Flame />{heater ? '加热器已安装' : '安装加热器'}</button>
        <button type="button" disabled={condenser} onClick={() => setCondenser(true)}><Snowflake />{condenser ? '冷凝器已安装' : '安装冷凝器'}</button>
      </div>
      <div className="separator-scope">
        <div><span>{heater && <Flame />}加热槽</span><span>{condenser && <Snowflake />}冷凝槽</span></div>
        <canvas ref={canvas} width={world.width} height={world.height} role="img" aria-label="分离装置模拟画布" />
      </div>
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

import { PackageCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { apparatusSize, createApparatusRenderer } from './apparatusArt'
import { DeviceBoard } from './DeviceBoard'
import type { DeviceLayout } from './DeviceBoard'
import { buildSmelter, castingGoal, oreCount, smelterOutput, stepSmelter } from './smelting'

const devices = [
  { id: 'furnace', name: '炉体', art: 'furnace', width: 30 },
  { id: 'mold', name: '铸模', art: 'mold', width: 28 },
] as const
type Part = typeof devices[number]['id']

export function SmelterDialog({ close, collect }: { close: () => void; collect: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world] = useState(buildSmelter)
  const [layout, setLayout] = useState<DeviceLayout<Part>>({})
  const [feedback, setFeedback] = useState('')
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState(() => smelterOutput(world))
  const [started, setStarted] = useState(false)
  const furnace = !!layout.furnace &&
    layout.furnace.x >= 12 && layout.furnace.x <= 42 &&
    layout.furnace.y >= 33 && layout.furnace.y <= 90
  const mold = !!layout.mold &&
    layout.mold.x >= 58 && layout.mold.x <= 88 &&
    layout.mold.y >= 50 && layout.mold.y <= 92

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
      <header><div><span className="valley-kicker">铜矿洞穴</span><h2 id="smelter-title">铜件铸造台</h2></div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭熔炼台"><X /></button></form></header>
      <p>从矿样中已分拣出原生铜。配置设备，把金属铜熔化、浇注并冷却成铜件。</p>
      <DeviceBoard devices={devices} layout={layout} onChange={(next) => { setLayout(next); setFeedback('') }}
        locked={started} running={running} captions={['金属铜料', '冷却台']}
        hint={['铜料须先熔化。铸模负责接住铜液，并让它冷却凝固成形。', '把炉体放在铜料附近，把铸模放在冷却台上承接浇注。']}>
        <canvas ref={canvas} className="apparatus-canvas" width={apparatusSize.width * 2} height={apparatusSize.height * 2} role="img" aria-label="铜矿冶炼模拟画布" />
      </DeviceBoard>
      <div className="separator-output">
        <span>炉区 <strong>{Math.round(output.maximum)}</strong> °C</span>
        <span>已入模 <strong>{output.formed}</strong> / {oreCount}</span>
        <span>已冷却 <strong data-testid="smelter-cooled">{output.cooled}</strong> / {castingGoal}</span>
      </div>
      <p className="separator-reading" role="status">{feedback || (output.ready ? '铸模里的铜件已经冷却。' : output.formed ? '铜已入模，正在冷却。' : started ? '金属铜料正在升温。' : '等待装置运行。')}</p>
      <div className="valley-dialog-actions">
        <button type="button" disabled={!Object.keys(layout).length || output.ready} onClick={() => {
          if (!furnace || !mold) {
            setFeedback(furnace ? '当前配置无法让铸模接住铜液。' : '当前配置没有对铜料有效加热。')
            return
          }
          setStarted(true)
          setRunning(!running)
        }}>{running ? '暂停铸造' : '开始铸造'}</button>
        <button type="button" className="valley-primary" disabled={!output.ready} onClick={collect}><PackageCheck />收取铜件</button>
      </div>
    </dialog>
  )
}

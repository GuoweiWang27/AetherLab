import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, Droplet, FlaskConical, LockKeyhole, Mountain, X } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { fieldAction, mapWidth, nearbyPlace, objectives, places, readValley, saveValley } from './progress'
import type { Place, Stage } from './progress'
import { SeparatorDialog } from './SeparatorDialog'
import { ValleyMap } from './ValleyMap'
import packageInfo from '../../package.json' with { type: 'json' }

const moveKeys: Record<string, -1 | 1> = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }
const targetByStage: Record<Stage, Place | null> = { survey: 'station', collect: 'pool', process: 'station', deliver: 'station', cave: 'cave', complete: null }
const results: Record<Stage, string> = {
  survey: '',
  collect: '供水中断。终端记录提到东侧浅滩还能采到盐水。',
  process: '已采集一瓶盐水。带回实验站，试着把两种成分分开。',
  deliver: '分离流程已记入图鉴。把这一瓶淡水交给供水终端。',
  cave: '实验站恢复供水，备用水轮启动。通往洞穴的闸门通电了。',
  complete: '你打开了洞穴入口，并保留了一份盐作为下一段探索的材料。',
}

export function Valley({ onLab }: { onLab: () => void }) {
  const [initial] = useState(readValley)
  const [stage, setStage] = useState(initial.stage)
  const [player, setPlayer] = useState({ x: initial.x, facing: 1 as -1 | 1, walking: false })
  const [notice, setNotice] = useState('')
  const [separating, setSeparating] = useState(false)
  const [book, setBook] = useState(false)
  const [ending, setEnding] = useState(false)
  const keys = useRef(new Set<string>())
  const activeDirection = useRef<0 | -1 | 1>(0)
  const position = useRef(initial.x)
  const journal = useRef<HTMLDialogElement>(null)
  const completion = useRef<HTMLDialogElement>(null)
  const nearby = nearbyPlace(player.x)
  const action = fieldAction(stage, nearby)
  const objective = objectives[stage]
  const caveOpen = stage === 'complete'
  const cavePowered = stage === 'cave' || caveOpen
  const discovered = stage === 'deliver' || cavePowered
  const modal = separating || book || ending

  function halt() {
    keys.current.clear()
    activeDirection.current = 0
    setPlayer((previous) => previous.walking ? { ...previous, walking: false } : previous)
  }

  function advance(next: Stage) {
    saveValley({ stage: next, x: position.current })
    setStage(next)
    setNotice(results[next])
  }

  function interact() {
    if (!action || modal) return
    halt()
    if (action.next) {
      advance(action.next)
      if (action.next === 'complete') setEnding(true)
      return
    }
    if (stage === 'process' && nearby === 'station') setSeparating(true)
    else if (nearby === 'station') setNotice(cavePowered ? '供水正常。东边洞穴入口已通电。' : '采样线索指向河谷东侧的浅滩。')
    else if (nearby === 'pool') setNotice('水面泛着淡绿，边缘留下了盐的白色沉积。')
    else if (nearby === 'cave') setNotice(caveOpen ? '闸门已经开启。洞穴的后续路线将在下一章展开。' : '入口终端缺电。先恢复实验站供水。')
  }

  const processKey = useEffectEvent((event: KeyboardEvent) => {
    if (modal || event.altKey || event.ctrlKey || event.metaKey) return
    if (Object.hasOwn(moveKeys, event.code)) {
      event.preventDefault()
      keys.current.add(event.code)
    }
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault()
      interact()
    }
  })

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => processKey(event)
    const keyup = (event: KeyboardEvent) => keys.current.delete(event.code)
    const stop = () => {
      keys.current.clear()
      activeDirection.current = 0
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', stop)
    }
  }, [])

  useEffect(() => {
    if (book) journal.current?.showModal()
    if (ending) completion.current?.showModal()
  }, [book, ending])

  useEffect(() => {
    let frame = 0
    let previous: number | undefined
    let walking = false
    function move(now: number) {
      const elapsed = Math.min(45, now - (previous ?? now))
      previous = now
      const direction = activeDirection.current ||
        Number([...keys.current].some((key) => moveKeys[key] === 1)) -
        Number([...keys.current].some((key) => moveKeys[key] === -1))
      if (direction && !modal) {
        position.current = Math.min(mapWidth - 12, Math.max(12, position.current + elapsed * direction * 0.113))
        const x = Math.round(position.current)
        const facing = direction > 0 ? 1 : -1
        setPlayer((previous) => previous.x === x && previous.walking && previous.facing === facing ? previous : { x, facing, walking: true })
        walking = true
      } else if (walking) {
        setPlayer((previous) => ({ ...previous, walking: false }))
        saveValley({ stage, x: position.current })
        walking = false
      }
      frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
    return () => cancelAnimationFrame(frame)
  }, [stage, modal])

  function startMove(event: PointerEvent<HTMLButtonElement>, direction: -1 | 1) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    activeDirection.current = direction
    nudge(direction, 3)
  }

  function nudge(direction: -1 | 1, distance = 12) {
    position.current = Math.min(mapWidth - 12, Math.max(12, position.current + direction * distance))
    setPlayer({ x: position.current, facing: direction, walking: false })
    saveValley({ stage, x: position.current })
  }

  const region = nearby ? places[nearby].name : '河谷小径'

  return (
    <main className="valley" aria-labelledby="valley-title">
      <header className="valley-header">
        <div className="valley-brand"><span><Compass /></span><div><strong>AetherLab</strong><small>探索模式 · v{packageInfo.version}</small></div></div>
        <div className="valley-nav">
          <button type="button" onClick={() => { halt(); setBook(true) }}><BookOpen /> 发现图鉴</button>
          <button type="button" onClick={() => { saveValley({ stage, x: position.current }); onLab() }}><FlaskConical /> 自由实验室</button>
        </div>
      </header>
      <div className="valley-content">
        <div className="valley-heading">
          <div><span className="valley-kicker">序章</span><h1 id="valley-title">河谷实验站</h1></div>
          <div className="valley-location" data-testid="valley-location"><Mountain />{region}</div>
        </div>
        <div className="valley-scene">
          <ValleyMap x={player.x} facing={player.facing} walking={player.walking} cavePowered={cavePowered} caveOpen={caveOpen} target={targetByStage[stage]} />
          <div className="valley-controls" aria-label="探索控制">
            <div>
              <button type="button" aria-label="向左移动" title="向左移动（A）" onPointerDown={(event) => startMove(event, -1)} onLostPointerCapture={halt} onPointerUp={halt} onPointerCancel={halt} onClick={(event) => { if (!event.detail) nudge(-1) }}><ArrowLeft /></button>
              <button type="button" aria-label="向右移动" title="向右移动（D）" onPointerDown={(event) => startMove(event, 1)} onLostPointerCapture={halt} onPointerUp={halt} onPointerCancel={halt} onClick={(event) => { if (!event.detail) nudge(1) }}><ArrowRight /></button>
            </div>
            <button type="button" className="valley-interact" disabled={!action} onClick={interact}><kbd>E</kbd>{action?.label ?? '靠近地标后交互'}</button>
          </div>
        </div>
        <div className="valley-details">
          <section className="valley-objective" aria-live="polite">
            <span className="valley-kicker">{stage === 'complete' ? '已完成' : '当前目标'}</span>
            <h2>{objective.title}</h2><p>{objective.hint}</p>
            {notice && <p className="valley-notice">{notice}</p>}
          </section>
          <section className="valley-pack">
            <span className="valley-kicker">随身材料</span>
            {stage === 'process' ? <p>盐水样本 <b>×1</b></p> : discovered ? <p>{stage === 'deliver' && <>淡水 <b>×1</b> <span>·</span> </>}盐 <b>×1</b></p> : <p>空</p>}
            <div className="valley-keys"><kbd>A</kbd> <kbd>D</kbd> 或方向键移动</div>
          </section>
        </div>
      </div>

      {separating && <SeparatorDialog close={() => setSeparating(false)} collect={() => { setSeparating(false); advance('deliver') }} />}
      {book && (
        <dialog ref={journal} className="valley-dialog" aria-labelledby="journal-title" onClose={() => setBook(false)}>
          <header><div><span className="valley-kicker">探索记录</span><h2 id="journal-title">发现图鉴</h2></div><form method="dialog"><button className="valley-icon" aria-label="关闭发现图鉴"><X /></button></form></header>
          {discovered ? <div className="journal-entry"><Droplet /><div><h3>盐水分离</h3><p>加热让水化为蒸汽，盐留在加热槽。冷凝器把蒸汽转回淡水。</p><p>已发现材料 · 淡水、盐</p></div></div> :
            <div className="journal-entry"><LockKeyhole /><div><h3>尚未发现可记录的流程</h3><p>完成盐水分离实验，图鉴会记下你的第一项发现。</p></div></div>}
        </dialog>
      )}
      {ending && (
        <dialog ref={completion} className="valley-dialog" aria-labelledby="completion-title" onClose={() => setEnding(false)}>
          <header><div><span className="valley-kicker">洞穴入口</span><h2 id="completion-title">河谷序章已完成</h2></div><Check /></header>
          <p>{results.complete}</p><p>洞穴内的矿物与冶炼属于下一章。</p>
          <form method="dialog" className="valley-dialog-actions"><button className="valley-primary">返回河谷</button></form>
        </dialog>
      )}
    </main>
  )
}

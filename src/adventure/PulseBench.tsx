import { useEffect, useMemo, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import { CircuitBoard } from './CircuitBoard'
import { initialPulseState, pulseMaxTemp, pulseMinPower, pulseTargetCharge, stepPulse } from './pulseCharger'
import { measure } from './ruinsState'
import type { Wiring } from './ruinsState'

export function PulseBench({ wiring, change, completed, record }: {
  wiring: Wiring
  change: (next: Wiring) => void
  completed: boolean
  record: (cleanRun: boolean) => void
}) {
  const [onTicks, setOnTicks] = useState(60)
  const [offTicks, setOffTicks] = useState(0)
  const [running, setRunning] = useState(false)
  const [hadOverheat, setHadOverheat] = useState(false)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const [state, setState] = useState(initialPulseState)
  const stateRef = useRef(initialPulseState)

  const power = useMemo(() => measure(wiring).chargerPower, [wiring])
  const dutyPercent = Math.round((onTicks / (onTicks + offTicks)) * 100)
  const loadOn = !running || (state.pulseOn && !state.overheated && !state.completed)

  useEffect(() => {
    if (!running || stateRef.current.overheated || stateRef.current.completed) return
    const clock = new SimulationClock()
    let previous = performance.now()
    let frame = 0
    function tick(now: number) {
      const steps = clock.advance(now - previous, 1)
      previous = now
      if (steps) {
        let next = stateRef.current
        for (let i = 0; i < steps; i++) {
          next = stepPulse(next, power, { onTicks, offTicks })
          if (next.overheated || next.completed) break
        }
        stateRef.current = next
        setState(next)
        if (next.overheated) {
          setHadOverheat(true)
          setRunning(false)
          return
        }
        if (next.completed) {
          setRunning(false)
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [offTicks, onTicks, power, running])

  function resetCharge() {
    setRunning(false)
    stateRef.current = initialPulseState
    setState(initialPulseState)
  }

  const statusText = state.completed
    ? '核心充能达到 100%，未超过安全温度。可以记录充能结果。'
    : state.overheated
      ? `核心温度触及 ${pulseMaxTemp.toFixed(1)} °C，过热保护已切断充能。请增大冷却间隔后重置充能。`
      : running
        ? power < pulseMinPower
          ? '充能器未获得足够功率，请检查下方直流回路与开关。'
          : state.pulseOn
            ? '定时脉冲导通中，正在向以太核心充能。'
            : '处于冷却间隔，核心自然散热中。'
        : '接好核心充能器回路并设置脉冲周期，使核心在不超温的前提下充满 100%。'

  return (
    <div className="pulse-bench">
      <div className="ruins-tools transport-controls">
        <label>
          <span>导通步数</span>
          <select aria-label="导通步数" value={onTicks} disabled={running}
            onChange={(event) => setOnTicks(Number(event.target.value))}>
            {[15, 20, 30, 60, 90].map((v) => <option key={v} value={v}>{v} 步</option>)}
          </select>
        </label>
        <label>
          <span>冷却间隔</span>
          <select aria-label="冷却间隔" value={offTicks} disabled={running}
            onChange={(event) => setOffTicks(Number(event.target.value))}>
            {[0, 15, 20, 30, 45, 60].map((v) => <option key={v} value={v}>{v === 0 ? '0 步（连续）' : `${v} 步`}</option>)}
          </select>
        </label>
        <span>占空比 <strong>{dutyPercent}%</strong></span>
        <button type="button" onClick={() => setRunning((prev) => !prev)} disabled={state.overheated || state.completed}>
          {running ? '暂停充能' : '启动充能'}
        </button>
        <button type="button" onClick={resetCharge}>重置充能</button>
        <button type="button"
          className={state.completed && !completed ? 'ruins-record-ready' : undefined}
          disabled={!state.completed || completed} onClick={() => record(!hadOverheat)}>
          记录充能结果
        </button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>脉冲提示</button>
      </div>

      {hint && <div className="apparatus-hint">
        <p>连续通电时，核心输入热功率大于散热能力，温度会在充满前突破 {pulseMaxTemp} °C。通过定时脉冲插入冷却间隔，可降低平均热功率，使温度稳定在安全区间内。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>在下方将电池、开关与核心充能器串联并合上开关；将导通步数设为 30 步、冷却间隔设为 30 步（占空比 50%），再启动充能即可安全充满。</p>}
      </div>}

      <div className="pulse-meters">
        <div className="pulse-meter">
          <div><span>核心电量</span><strong data-testid="pulse-charge">{state.charge.toFixed(1)}%</strong></div>
          <div className="pulse-bar"><span style={{ width: `${Math.min(100, state.charge / pulseTargetCharge * 100)}%` }} /></div>
        </div>
        <div className="pulse-meter" data-danger={state.temperature >= 75 || state.overheated}>
          <div><span>核心温度（上限 {pulseMaxTemp} °C）</span><strong data-testid="pulse-temp">{state.temperature.toFixed(1)} °C</strong></div>
          <div className="pulse-bar pulse-temp-bar"><span style={{ width: `${Math.min(100, state.temperature / pulseMaxTemp * 100)}%` }} /></div>
        </div>
      </div>

      <dl className="ruins-readings transport-counts">
        <div><dt>脉冲门状态</dt><dd>{running ? (state.pulseOn ? '导通充能' : '间隔散热') : state.overheated ? '过热切断' : state.completed ? '已充满' : '待机'}</dd></div>
        <div><dt>峰值温度</dt><dd>{state.peakTemperature.toFixed(1)} °C</dd></div>
        <div><dt>运行步数</dt><dd>{state.tick}</dd></div>
        <div><dt>零超温挑战</dt><dd>{hadOverheat ? '已触发过热' : '保持中'}</dd></div>
      </dl>

      <p className="device-message" role="status">{statusText}</p>
      <CircuitBoard wiring={wiring} change={change} mode="pulse" loadOn={loadOn} />
    </div>
  )
}

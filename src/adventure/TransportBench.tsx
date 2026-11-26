import { useEffect, useMemo, useRef, useState } from 'react'
import { SimulationClock } from '../engine/clock'
import { CircuitBoard } from './CircuitBoard'
import { measure } from './ruinsState'
import type { Wiring } from './ruinsState'
import { batchComplete, batchSize, initialBatch, reachedLimit, stepBatch, targetCount, transitTicks } from './transport'
import type { ControlRule } from './transport'

export function TransportBench({ wiring, change, completed, record }: {
  wiring: Wiring; change: (wiring: Wiring) => void; completed: boolean; record: () => void
}) {
  const [batch, setBatch] = useState(initialBatch)
  const batchRef = useRef(initialBatch)
  const [rule, setRule] = useState<ControlRule>({ sensor: 'off', threshold: targetCount })
  const [running, setRunning] = useState(false)
  const live = useMemo(() => measure(wiring), [wiring])
  const cutoff = useMemo(() => measure(wiring, undefined, false), [wiring])
  const limited = reachedLimit(batch, rule)
  const canRun = batch.transit.length > 0 || (live.feederPower >= 1 && !limited && batch.fed < batchSize)
  const drained = !running && batch.transit.length === 0 && (limited || batch.fed === batchSize)

  useEffect(() => {
    if (!running) return
    const clock = new SimulationClock()
    let previous = performance.now()
    let frame = 0
    function tick(now: number) {
      const steps = clock.advance(now - previous, 1)
      previous = now
      if (steps) {
        let next = batchRef.current
        for (let i = 0; i < steps; i++) {
          const readings = reachedLimit(next, rule) ? cutoff : live
          next = stepBatch(next, rule, readings.feederPower >= 1, readings.collectorPower >= 1)
        }
        batchRef.current = next
        setBatch(next)
        if ((reachedLimit(next, rule) || next.fed === batchSize) && next.transit.length === 0) {
          setRunning(false)
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [cutoff, live, rule, running])

  return <>
    <p>从料仓定量回收 {targetCount} 粒样品，途中不能丢失。用计数触发自动停料。</p>
    <div className="transport-lane" aria-label="样品输送带">
      <span>送料器</span>
      <div className="transport-track" aria-hidden="true">
        {batch.transit.map(({ id, remaining }) => <i key={id} style={{ left: `${(1 - remaining / transitTicks) * 100}%` }} />)}
      </div>
      <span>回收器</span>
    </div>
    <dl className="ruins-readings transport-counts">
      <div><dt>料仓</dt><dd>{batchSize - batch.fed} 粒</dd></div>
      <div><dt>已送料</dt><dd>{batch.fed} 粒</dd></div>
      <div><dt>已回收</dt><dd data-testid="transport-recovered">{batch.recovered} 粒</dd></div>
      <div><dt>未回收</dt><dd>{batch.rejected} 粒</dd></div>
    </dl>
    <div className="ruins-tools transport-controls">
      <label>停料规则 <select value={rule.sensor} disabled={running || batch.fed > 0}
        onChange={(event) => setRule({ ...rule, sensor: event.target.value as ControlRule['sensor'] })}>
        <option value="off">手动控制</option><option value="fed">送料计数达到阈值</option><option value="recovered">回收计数达到阈值</option>
      </select></label>
      <label>阈值 <select value={rule.threshold} disabled={running || batch.fed > 0 || rule.sensor === 'off'}
        onChange={(event) => setRule({ ...rule, threshold: Number(event.target.value) })}>
        {Array.from({ length: batchSize }, (_, index) => index + 1).map((value) => <option key={value}>{value}</option>)}
      </select></label>
      <button type="button" disabled={!running && !canRun}
        onClick={() => setRunning(!running)}>{running ? '暂停输送' : '运行批次'}</button>
      <button type="button" onClick={() => { setRunning(false); batchRef.current = initialBatch; setBatch(initialBatch) }}>重置批次</button>
      <button type="button"
        className={!completed && !running && batchComplete(batch, rule) ? 'ruins-record-ready' : undefined}
        disabled={completed || running || !batchComplete(batch, rule)} onClick={record}>记录回收结果</button>
      <span role="status">{limited ? '控制器已切断送料支路。' : live.feederPower < 1 ? '送料支路功率不足。' : running ? '样品正在输送。' : '批次待机。'}</span>
    </div>
    {drained && !batchComplete(batch, rule) && <p role="status">
      {batch.rejected > 0 ? '有样品到达时回收器未运行。' : batch.recovered > targetCount
        ? '停料时仍有样品在输送带上，回收数量超过了目标。' : '本批次未达到自动定量回收目标。'}
    </p>}
    <CircuitBoard wiring={wiring} change={change} mode="transport" loadOn={!limited} />
  </>
}

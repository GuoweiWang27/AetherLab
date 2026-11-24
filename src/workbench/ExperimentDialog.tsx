import { ChartNoAxesCombined, X } from 'lucide-react'
import type { RefObject } from 'react'
import type { ExperimentSample } from './experiments'

function Sparkline({ samples, field, name, units }: {
  samples: ExperimentSample[]
  field: 'count' | 'temperature' | 'reactions'
  name: string
  units: string
}) {
  const values = samples.map((sample) => sample[field])
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const points = values.map((value, index) => [
    6 + index / Math.max(1, values.length - 1) * 288,
    52 - (value - minimum) / (maximum - minimum || 1) * 44,
  ])
  return (
    <div className="experiment-chart">
      <div><strong>{name}</strong><span>{values.length ? values.at(-1)!.toFixed(field === 'temperature' ? 1 : 0) + units : '—'}</span></div>
      <svg role="img" aria-label={name + '趋势图'} viewBox="0 0 300 58" preserveAspectRatio="none">
        <path d="M6 52H294" className="chart-base" />
        <polyline points={points.map((pair) => pair.join(',')).join(' ')} />
        {points.length === 1 && <circle cx={points[0]![0]} cy={points[0]![1]} r="2" />}
      </svg>
      {values.length > 0 && <small>最小 {minimum.toFixed(1)} · 最大 {maximum.toFixed(1)}</small>}
    </div>
  )
}

export function ExperimentDialog({ dialogRef, samples, recording, onToggle, onNotes, notes }: {
  dialogRef: RefObject<HTMLDialogElement | null>
  samples: ExperimentSample[]
  recording: boolean
  notes: string
  onToggle: () => void
  onNotes: (notes: string) => void
}) {
  return (
    <dialog ref={dialogRef} className="settings-dialog scene-dialog" aria-labelledby="experiment-title">
      <header className="settings-heading">
        <h2 id="experiment-title"><ChartNoAxesCombined /> 实验记录</h2>
        <form method="dialog"><button type="submit" className="icon-button" aria-label="关闭实验记录"><X /></button></form>
      </header>
      <div className="scene-content">
        <div className="scene-actions"><button type="button" onClick={onToggle}>{recording ? '停止记录' : '开始记录'}</button><span data-testid="sample-count">样本 {samples.length}</span></div>
        <p>运行时每半秒取样，单步时每步取样。保留最近 120 个样本。</p>
        <Sparkline name="粒子数" samples={samples} field="count" units="" />
        <Sparkline name="材料平均温度" samples={samples} field="temperature" units=" °C" />
        <Sparkline name="累计反应" samples={samples} field="reactions" units="" />
        <label className="scene-field">实验备注<textarea maxLength={4000} rows={2} value={notes} onChange={(event) => onNotes(event.target.value)} /></label>
      </div>
    </dialog>
  )
}

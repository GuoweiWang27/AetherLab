import { Pause, Play, StepForward, Trash2, X } from 'lucide-react'
import type { RefObject } from 'react'
import { simulationSpeeds } from '../engine/clock'
import type { SimulationSpeed } from '../engine/clock'

export interface SimulationControlsProps {
  running: boolean
  speed: SimulationSpeed
  hasParticles: boolean
  onToggle: () => void
  onStep: () => void
  onSpeed: (speed: SimulationSpeed) => void
  onClear: () => void
}

export function SimulationControls({ running, speed, hasParticles, onToggle, onStep, onSpeed, onClear }: SimulationControlsProps) {
  const ToggleIcon = running ? Pause : Play
  const toggleLabel = running ? '暂停模拟' : '继续模拟'
  return (
    <div className="simulation-controls" role="group" aria-label="模拟控制">
      <button type="button" className="simulation-toggle" aria-label={toggleLabel} title={`${toggleLabel} (Space)`} aria-keyshortcuts="Space" onClick={onToggle}>
        <ToggleIcon /><span>{running ? '暂停' : '继续'}</span>
      </button>
      <button type="button" className="icon-button" disabled={running} aria-label="单步运行" title="暂停后推进一帧模拟" onClick={onStep}><StepForward /></button>
      <select aria-label="模拟速度" title="模拟速度" value={speed} onChange={(event) => {
        const chosen = simulationSpeeds.find((option) => option === Number(event.target.value))
        if (chosen) onSpeed(chosen)
      }}>
        {simulationSpeeds.map((option) => <option key={option} value={option}>{option}×</option>)}
      </select>
      <button type="button" className="icon-button clear-button" disabled={!hasParticles} aria-label="清空世界" title="清空世界" onClick={onClear}><Trash2 /></button>
    </div>
  )
}

export function ClearWorldDialog({ dialogRef, onClear }: { dialogRef: RefObject<HTMLDialogElement | null>; onClear: () => void }) {
  return (
    <dialog ref={dialogRef} className="settings-dialog" aria-labelledby="clear-world-title">
      <form method="dialog" onSubmit={(event) => {
        if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'clear') onClear()
      }}>
        <div className="settings-heading">
          <h2 id="clear-world-title"><Trash2 /> 清空世界</h2>
          <button type="submit" value="cancel" className="icon-button" aria-label="关闭清空确认"><X /></button>
        </div>
        <p className="clear-description">清除材料和反应记录，并将画布温度恢复至室温。</p>
        <div className="dialog-actions">
          <button type="submit" value="cancel" autoFocus>取消</button>
          <button type="submit" value="clear" className="confirm-clear">确认清空</button>
        </div>
      </form>
    </dialog>
  )
}

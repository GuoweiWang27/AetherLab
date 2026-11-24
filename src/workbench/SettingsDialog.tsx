import { Grid3X3, Ruler, Settings2, X } from 'lucide-react'
import type { RefObject } from 'react'
import type { Preferences } from './preferences'

interface SettingsDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  settings: Preferences
  onSetting: (key: keyof Preferences, checked: boolean) => void
}

export function SettingsDialog({ dialogRef, settings, onSetting }: SettingsDialogProps) {
  return (
    <dialog ref={dialogRef} className="settings-dialog" aria-labelledby="settings-title">
      <div className="settings-heading">
        <h2 id="settings-title"><Settings2 /> 工作台设置</h2>
        <form method="dialog">
          <button type="submit" className="icon-button" aria-label="关闭设置" title="关闭设置"><X /></button>
        </form>
      </div>
      <div className="settings-options">
        <label>
          <Grid3X3 />
          <span><strong>画布网格</strong><small>显示画布上的参考点。</small></span>
          <input type="checkbox" role="switch" checked={settings.grid} onChange={(event) => onSetting('grid', event.target.checked)} />
        </label>
        <label>
          <Ruler />
          <span><strong>坐标标尺</strong><small>显示画布边缘的 X、Y 刻度。</small></span>
          <input type="checkbox" role="switch" checked={settings.rulers} onChange={(event) => onSetting('rulers', event.target.checked)} />
        </label>
      </div>
    </dialog>
  )
}

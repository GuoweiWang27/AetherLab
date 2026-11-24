import { Crosshair, PanelRightClose, SlidersHorizontal } from 'lucide-react'
import { ambientTemperature } from '../engine/thermal'
import type { ReactionActivity } from '../engine/reactionActivity'
import type { Cell } from './canvas'
import { MaterialSwatch } from './MaterialLibrary'
import { categories } from './materials'
import type { Material } from './materials'
import { ReactionLog } from './ReactionLog'

interface InspectorProps {
  material: Material
  point: Cell | null
  cellMaterial: Material | undefined
  cellBurning: boolean
  cellTemperature: number | null
  cellSalinity: number | null
  activity?: ReactionActivity
  onClose: () => void
}

export function Inspector({ material, point, cellMaterial, cellBurning, cellTemperature, cellSalinity, activity, onClose }: InspectorProps) {
  const category = categories.find((item) => item.id === material.category)

  return (
    <aside className="panel inspector-panel" aria-labelledby="inspector-title" id="inspector-panel">
      <div className="panel-heading">
        <h2 id="inspector-title"><SlidersHorizontal /> 检查器</h2>
        <button type="button" className="icon-button panel-action" aria-label="收起检查器" title="收起检查器" onClick={onClose}>
          <PanelRightClose />
        </button>
      </div>
      <div className="inspector-content">
        {activity ? <ReactionLog activity={activity} total={activity.total} /> : <>
        <section aria-labelledby="selected-material-title">
          <h3 id="selected-material-title" className="section-label">所选材料</h3>
          <div className="material-identity">
            <MaterialSwatch material={material} large />
            <div><strong>{material.name}</strong><span lang="en">{material.english}</span></div>
          </div>
          <dl className="material-properties">
            <div><dt>分类</dt><dd>{category?.name}</dd></div>
            <div><dt>默认物态</dt><dd>{material.state}</dd></div>
            <div><dt>材料颜色</dt><dd><i style={{ backgroundColor: material.color }} /> <code>{material.color.toUpperCase()}</code></dd></div>
            <div><dt>模拟密度权重</dt><dd><code>{material.density}</code></dd></div>
            <div><dt>初始温度</dt><dd><code>{material.defaultTemperature ?? ambientTemperature} °C</code></dd></div>
            <div><dt>可燃性</dt><dd>{material.fuel ? '可引燃' : '—'}</dd></div>
          </dl>
          <p className="material-description">{material.description}</p>
        </section>

        <section className="cell-section" aria-labelledby="cell-title">
          <h3 id="cell-title" className="section-label"><Crosshair /> 画布格点</h3>
          <dl className="coordinate-grid">
            <div><dt>X</dt><dd>{point?.x ?? '—'}</dd></div>
            <div><dt>Y</dt><dd>{point?.y ?? '—'}</dd></div>
          </dl>
          <p className="cell-note" data-testid="cell-material">当前格点：{cellMaterial?.name ?? '—'}</p>
          <p className="cell-note">实时温度 <code data-testid="cell-temperature">{cellTemperature === null ? '—' : `${cellTemperature.toFixed(1)} °C`}</code></p>
          {cellSalinity !== null && <p className="cell-note">盐浓度（模拟） <code data-testid="cell-salinity">{(cellSalinity * 100).toFixed(1)}%</code></p>}
          {cellBurning && <p className="cell-burning">燃烧中</p>}
        </section>
        </>}
      </div>
    </aside>
  )
}

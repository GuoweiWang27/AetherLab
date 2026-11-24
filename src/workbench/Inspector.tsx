import { Crosshair, PanelRightClose, SlidersHorizontal } from 'lucide-react'
import type { Cell } from './canvas'
import { MaterialSwatch } from './MaterialLibrary'
import { categories } from './materials'
import type { Material } from './materials'

interface InspectorProps {
  material: Material
  point: Cell | null
  onClose: () => void
}

export function Inspector({ material, point, onClose }: InspectorProps) {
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
        <section aria-labelledby="selected-material-title">
          <h3 id="selected-material-title" className="section-label">所选材料</h3>
          <div className="material-identity">
            <MaterialSwatch material={material} large />
            <div><strong>{material.name}</strong><span lang="en">{material.english}</span></div>
          </div>
          <dl className="material-properties">
            <div><dt>分类</dt><dd>{category?.name}</dd></div>
            <div><dt>默认物态</dt><dd>{material.state}</dd></div>
            <div><dt>预览颜色</dt><dd><i style={{ backgroundColor: material.color }} /> <code>{material.color.toUpperCase()}</code></dd></div>
          </dl>
          <p className="material-description">{material.description}</p>
        </section>

        <section className="cell-section" aria-labelledby="cell-title">
          <h3 id="cell-title" className="section-label"><Crosshair /> 画布坐标</h3>
          <dl className="coordinate-grid">
            <div><dt>X</dt><dd>{point?.x ?? '—'}</dd></div>
            <div><dt>Y</dt><dd>{point?.y ?? '—'}</dd></div>
          </dl>
          <p className="cell-note">坐标随指针实时更新。粒子属性将在模拟接入后显示。</p>
        </section>
      </div>
    </aside>
  )
}

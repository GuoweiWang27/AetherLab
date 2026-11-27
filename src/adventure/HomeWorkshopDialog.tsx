import { CheckCircle2, FlaskConical, Hammer, Package, Sparkles, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { homeBuildings, resourceMeta } from './openWorldData'
import type { ResourceId } from './openWorldData'
import { canBuildHome, openWorldTechStats } from './openWorldState'
import type { OpenWorldSave } from './openWorldState'

export function HomeWorkshopDialog({ save, onBuild, onLab, close }: {
  save: OpenWorldSave
  onBuild: (buildingId: string) => void
  onLab: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  const tech = openWorldTechStats(save)

  return (
    <dialog ref={dialog} className="valley-dialog world-map-dialog" aria-labelledby="home-workshop-title" onClose={close}>
      <header>
        <div>
          <span className="valley-kicker">我的自宅实验室 · 自由建造</span>
          <h2 id="home-workshop-title">自宅工坊与背包</h2>
        </div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭自宅工坊"><X /></button></form>
      </header>

      <div className="home-inventory-bar">
        <span><Package size={15} /> 随身材料：</span>
        {(Object.keys(resourceMeta) as ResourceId[]).map((id) => (
          <span key={id} className="inv-chip">
            <i style={{ background: resourceMeta[id].color }} />
            {resourceMeta[id].name} <b>×{save.inventory[id]}</b>
          </span>
        ))}
      </div>

      <p>
        当前可用科技点 <strong>{tech.available}</strong>（已修复野外装置累计获得 {tech.earned} 点）。用野外采回的资源和科技点扩建自宅庭院，或随时进入自由实验室动手实验！
      </p>

      <div className="region-list">
        {homeBuildings.map((b) => {
          const built = save.buildings.includes(b.id)
          const buildable = canBuildHome(save, b.id)
          const reqs = (Object.entries(b.materials) as [ResourceId, number][])
            .map(([r, n]) => `${resourceMeta[r].name} ×${n}`)
            .join(' · ')
          return (
            <div key={b.id} className="region-card" data-current={built}>
              <div>
                <span className="valley-kicker">
                  {built ? '已建成 · 展示于自宅庭院' : `需求：${b.techCost} 科技点 · ${reqs}`}
                </span>
                <h3>{b.name}</h3>
                <p>{b.description}</p>
              </div>
              {built ? (
                <button type="button" className="valley-primary" onClick={() => { close(); onLab() }}>
                  <FlaskConical /> 去自由实验室
                </button>
              ) : (
                <button type="button" disabled={!buildable} onClick={() => onBuild(b.id)}>
                  <Hammer /> 建造
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="world-map-footer">
        <span style={{ marginInlineEnd: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} /> 已建成自宅设施 {save.buildings.length} / {homeBuildings.length}
        </span>
        <button type="button" className="valley-primary" onClick={() => { close(); onLab() }}>
          <FlaskConical /> 直接进入自由实验室
        </button>
        {save.buildings.length === homeBuildings.length && (
          <span className="valley-kicker"><CheckCircle2 size={14} /> 自宅已全部落成！</span>
        )}
      </div>
    </dialog>
  )
}

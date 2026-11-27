import { Compass, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { biomeInfo, fogCellSize, fogCols, fogRows, repairablePois, worldHeight, worldPois, worldWidth } from './openWorldData'
import type { OpenWorldSave } from './openWorldState'

export function OpenWorldMapDialog({ save, onTeleport, onReset, close }: {
  save: OpenWorldSave
  onTeleport: (x: number, y: number, label: string) => void
  onReset: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => { dialog.current?.showModal() }, [])

  const exploredSet = new Set(save.explored)
  const repairedSet = new Set(save.repaired)
  const explorePct = Math.round((save.explored.length / (fogCols * fogRows)) * 100)

  const discoveredPois = worldPois.filter((poi) => {
    if (poi.kind === 'home') return true
    const col = Math.floor(poi.x / fogCellSize)
    const row = Math.floor(poi.y / fogCellSize)
    return exploredSet.has(`${col},${row}`)
  })

  return (
    <dialog ref={dialog} className="valley-dialog world-map-dialog" aria-labelledby="ow-map-title" onClose={close}>
      <header>
        <div>
          <span className="valley-kicker">开放世界全景图 · 探索度 {explorePct}%</span>
          <h2 id="ow-map-title">以太河谷大世界</h2>
        </div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭大地图"><X /></button></form>
      </header>

      <div className="world-map-legend">
        <span><i style={{ background: biomeInfo.home.color }} /> 中央 · 自宅基地</span>
        <span><i style={{ background: biomeInfo.math.color }} /> 北 · 星穹高地（数学）</span>
        <span><i style={{ background: biomeInfo.physics.color }} /> 东 · 矿脉地热谷（物理）</span>
        <span><i style={{ background: biomeInfo.chemistry.color }} /> 南 · 盐碱湿地（化学）</span>
        <span><i style={{ background: biomeInfo.ruins.color }} /> 西 · 古代遗迹（自动化）</span>
      </div>

      <div className="world-map-canvas">
        <svg viewBox="0 0 600 450" role="img" aria-label="开放世界全景迷雾地图">
          <rect x="0" y="0" width="600" height="450" fill="#09121a" />
          {/* Explored cells */}
          {save.explored.map((key) => {
            const [cStr, rStr] = key.split(',')
            const col = Number(cStr)
            const row = Number(rStr)
            const cx = (col + 0.5) * fogCellSize
            const cy = (row + 0.5) * fogCellSize
            const fill = cy < 650 ? '#203b52' : cy > 1150 ? '#20473d' : cx > 1500 ? '#472f2a' : cx < 900 ? '#233348' : '#2e4a4e'
            return (
              <rect
                key={key}
                x={(col * fogCellSize / worldWidth) * 600}
                y={(row * fogCellSize / worldHeight) * 450}
                width={(fogCellSize / worldWidth) * 600 + 0.5}
                height={(fogCellSize / worldHeight) * 450 + 0.5}
                fill={fill}
              />
            )
          })}

          {/* Discovered POIs (clickable to fast travel) */}
          {discoveredPois.map((poi) => {
            const mx = (poi.x / worldWidth) * 600
            const my = (poi.y / worldHeight) * 450
            const done = repairedSet.has(poi.id)
            const color = poi.kind === 'home' ? '#f6d699' : done ? '#80f2c4' : biomeInfo[poi.biome].color
            return (
              <g
                key={poi.id}
                className="world-map-node"
                data-clickable="true"
                onClick={() => onTeleport(poi.x, poi.y + 42, poi.name)}
              >
                <circle cx={mx} cy={my} r={poi.kind === 'home' ? 8 : 6} fill="#112029" stroke={color} strokeWidth="2.5" />
                <text x={mx} y={my - 10} textAnchor="middle" fill="#eaf5f5" fontSize="9.5">{poi.name}</text>
              </g>
            )
          })}

          {/* Player marker */}
          <circle
            cx={(save.x / worldWidth) * 600}
            cy={(save.y / worldHeight) * 450}
            r="5"
            fill="#ffffff"
            stroke="#10202a"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <p>
        已探索 <strong>{explorePct}%</strong> 地图 · 已修复野外装置 <strong>{save.repaired.length}/{repairablePois.length}</strong> · 点击地图上任意已发现地标即可快速传送！
      </p>

      <div className="world-map-footer">
        <button type="button" className="valley-primary" style={{ marginInlineEnd: 'auto' }}
          onClick={() => onTeleport(1200, 955, '我的自宅实验室')}>
          <Compass /> 快速返回自宅
        </button>
        {confirmReset ? (
          <>
            <span>确认清空开放世界探索、背包与自宅建筑？</span>
            <button type="button" onClick={() => setConfirmReset(false)}>取消</button>
            <button type="button" className="valley-primary" onClick={() => { setConfirmReset(false); onReset() }}>确认重置</button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)}><RotateCcw /> 重置世界</button>
        )}
      </div>
    </dialog>
  )
}

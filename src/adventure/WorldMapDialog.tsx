import { RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ExplorationSummary, RegionId } from './journal'

const branchColors = {
  origin: '#eac69a',
  math: '#6ee7d8',
  physics: '#f0b27a',
  chemistry: '#7ed89c',
} as const

export function WorldMapDialog({ current, summary, onTravel, onReset, close }: {
  current: RegionId
  summary: ExplorationSummary
  onTravel: (region: RegionId) => void
  onReset?: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => { dialog.current?.showModal() }, [])

  const byId = new Map(summary.chapters.map((c) => [c.id, c]))
  const links: [RegionId, RegionId, string][] = [
    ['valley', 'observatory', branchColors.math],
    ['observatory', 'logic', branchColors.math],
    ['logic', 'scheduler', branchColors.math],
    ['valley', 'cave', branchColors.physics],
    ['cave', 'ruins', branchColors.physics],
    ['ruins', 'core', branchColors.physics],
  ]

  return (
    <dialog ref={dialog} className="valley-dialog world-map-dialog" aria-labelledby="region-map-title" onClose={close}>
      <header>
        <div>
          <span className="valley-kicker">以太河谷探索大地图 · 三线架构</span>
          <h2 id="region-map-title">区域地图</h2>
        </div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭区域地图"><X /></button></form>
      </header>

      <div className="world-map-legend">
        <span><i style={{ background: branchColors.math }} /> 主线 M · 数学与逻辑（已开放）</span>
        <span><i style={{ background: branchColors.physics }} /> 主线 P · 物理与工程（已开放）</span>
        <span><i style={{ background: branchColors.chemistry }} /> 主线 C · 化学与物质（后续开放）</span>
      </div>

      <div className="world-map-canvas">
        <svg viewBox="0 0 670 250" role="img" aria-label="三线探索拓扑地图">
          {/* Planned Chemistry branch preview */}
          <path d="M 90 140 C 140 205, 190 212, 245 212 L 410 212" fill="none" stroke="#365c4a" strokeWidth="2.5" strokeDasharray="6 6" />
          <g opacity="0.55">
            <circle cx="245" cy="212" r="14" fill="#132524" stroke="#4f886b" strokeWidth="2" />
            <text x="245" y="240" textAnchor="middle" fill="#89b59d" fontSize="11">C1 盐碱湿地（待开放）</text>
            <circle cx="410" cy="212" r="14" fill="#132524" stroke="#4f886b" strokeWidth="2" />
            <text x="410" y="240" textAnchor="middle" fill="#89b59d" fontSize="11">C2 催化培育站（待开放）</text>
          </g>

          {/* Active links */}
          {links.map(([fromId, toId, color]) => {
            const a = byId.get(fromId)!
            const b = byId.get(toId)!
            const active = b.unlocked
            const midX = (a.mapX + b.mapX) / 2
            return (
              <path
                key={`${fromId}-${toId}`}
                d={`M ${a.mapX} ${a.mapY} C ${midX} ${a.mapY}, ${midX} ${b.mapY}, ${b.mapX} ${b.mapY}`}
                fill="none"
                stroke={active ? color : '#3b505d'}
                strokeWidth={active ? 3 : 2}
                strokeDasharray={active ? undefined : '5 5'}
              />
            )
          })}

          {/* Interactive nodes */}
          {summary.chapters.map((chapter) => {
            const isCurrent = chapter.id === current
            const stroke = chapter.completed ? '#8bf2c4' : chapter.unlocked ? branchColors[chapter.branch] : '#4a606d'
            return (
              <g
                key={chapter.id}
                className="world-map-node"
                data-clickable={chapter.unlocked && !isCurrent}
                onClick={() => { if (chapter.unlocked && !isCurrent) onTravel(chapter.id) }}
              >
                {isCurrent && <circle cx={chapter.mapX} cy={chapter.mapY} r="22" fill="none" stroke="#f5d59c" strokeWidth="2" strokeDasharray="4 3" />}
                <circle
                  cx={chapter.mapX}
                  cy={chapter.mapY}
                  r="15"
                  fill={isCurrent ? '#2e4c56' : chapter.completed ? '#1c3e3a' : '#14242f'}
                  stroke={stroke}
                  strokeWidth={isCurrent ? 3 : 2}
                />
                <text x={chapter.mapX} y={chapter.mapY + 4} textAnchor="middle" fill="#eef6f6" fontSize="11" fontWeight="600">
                  {chapter.completed ? '✓' : chapter.branch === 'math' ? 'M' : chapter.branch === 'physics' ? 'P' : '★'}
                </text>
                <text x={chapter.mapX} y={chapter.mapY + 30} textAnchor="middle" fill={chapter.unlocked ? '#e7f2f2' : '#7f97a3'} fontSize="11">
                  {chapter.name}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <p>
        已完成 {summary.chapters.filter((c) => c.completed).length}/{summary.chapters.length} 个已开放区域 · 累计获得 <strong>{summary.techEarned}</strong> 科技点。点击地图节点或下方列表即可前往。
      </p>

      <div className="region-list">
        {summary.chapters.map((chapter) => (
          <div key={chapter.id} className="region-card" data-current={chapter.id === current} data-locked={!chapter.unlocked}>
            <div>
              <span className="valley-kicker">{chapter.kicker}{chapter.completed ? ' · 已完成' : chapter.unlocked ? ' · 可探索' : ' · 未解锁'}</span>
              <h3>{chapter.name}</h3>
              <p>{chapter.summary}</p>
            </div>
            <button type="button" disabled={!chapter.unlocked || chapter.id === current} onClick={() => onTravel(chapter.id)}>
              {chapter.id === current ? '当前位置' : chapter.unlocked ? '前往' : '未解锁'}
            </button>
          </div>
        ))}
      </div>

      {onReset && (
        <div className="world-map-footer">
          {confirmReset ? (
            <>
              <span>确认清空全部探索进度与科技点，从河谷序章重新开始？</span>
              <button type="button" onClick={() => setConfirmReset(false)}>取消</button>
              <button type="button" className="valley-primary" onClick={() => { setConfirmReset(false); onReset() }}>确认重置</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmReset(true)}><RotateCcw /> 重置探索进度</button>
          )}
        </div>
      )}
    </dialog>
  )
}

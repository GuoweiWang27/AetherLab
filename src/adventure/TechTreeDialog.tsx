import { CheckCircle2, FlaskConical, Sparkles, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ExplorationSummary } from './journal'
import { techNodes } from './techTree'
import type { TechId, TechSave } from './techTree'

export function TechTreeDialog({ summary, tech, onUnlock, onLab, close }: {
  summary: ExplorationSummary
  tech: TechSave
  onUnlock: (id: TechId) => void
  onLab: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  return (
    <dialog ref={dialog} className="valley-dialog journal-dialog" aria-labelledby="tech-title" onClose={close}>
      <header>
        <div>
          <span className="valley-kicker">自宅研发 · 科技树</span>
          <h2 id="tech-title">科技点与自宅实验</h2>
        </div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭科技树"><X /></button></form>
      </header>

      <p>
        每完成任意探索实验即可立刻点亮 <strong>+1 科技点</strong>。当前可用 <strong>{summary.techAvailable}</strong> 点（累计获得 {summary.techEarned} 点，已点亮 {summary.techUnlockedCount}/{techNodes.length} 项科技）。
      </p>

      <div className="region-list">
        {techNodes.map((node) => {
          const unlocked = tech.unlocked.includes(node.id)
          const affordable = summary.techAvailable >= node.cost
          return (
            <div key={node.id} className="region-card" data-current={unlocked}>
              <div>
                <span className="valley-kicker">
                  {node.branch === 'math' ? '数学与逻辑' : node.branch === 'physics' ? '物理与工程' : node.branch === 'chemistry' ? '化学与物质' : '河谷基础'} · {unlocked ? '已点亮' : `需要 ${node.cost} 科技点`}
                </span>
                <h3>{node.title}</h3>
                <p>{unlocked ? node.labHint : node.description}</p>
              </div>
              {unlocked ? (
                <button type="button" className="valley-primary" onClick={() => { close(); onLab() }}>
                  <FlaskConical /> 去自宅实验
                </button>
              ) : (
                <button type="button" disabled={!affordable} onClick={() => onUnlock(node.id)}>
                  <Sparkles /> 点亮 ({node.cost})
                </button>
              )}
            </div>
          )
        })}
      </div>

      {summary.techUnlockedCount > 0 && (
        <div className="valley-dialog-actions">
          <span className="valley-kicker"><CheckCircle2 size={14} /> 已解锁的科技蓝图可在自由实验室随时复现实验</span>
        </div>
      )}
    </dialog>
  )
}

import { memo } from 'react'
import { Waypoints } from 'lucide-react'
import { reactionCatalog, reactionCodes, reactionLegend } from '../engine/reactionCatalog'
import { reactionHistoryLimit } from '../engine/reactionActivity'
import type { ReactionActivity } from '../engine/reactionActivity'

export const ReactionLog = memo(function ReactionLog({ activity, total }: { activity: ReactionActivity; total: number }) {
  return (
    <section className="reaction-log" aria-labelledby="reaction-log-title">
      <div className="reaction-log-header">
        <h3 className="section-label" id="reaction-log-title"><Waypoints /> 反应记录</h3>
        <span aria-label="反应总数" data-testid="reaction-total">{total}</span>
      </div>
      {total === 0 ? <p className="reaction-empty">暂无反应。可让盐粒接触水，再观察画布标记。</p> : (
        <>
          <p className="reaction-log-count">显示最近 {Math.min(total, reactionHistoryLimit)} 条</p>
          <ol className="reaction-entries">
            {activity.recent().map((event) => {
              const entry = reactionCatalog[event.id]
              const code = event.stirred ? reactionCodes.stirring : event.catalyzed ? reactionCodes.catalyst : reactionCodes[entry.kind]
              const color = reactionLegend.find((item) => item.code === code)?.color
              return (
                <li key={event.sequence}>
                  <div className="reaction-entry-name">
                    <i style={{ backgroundColor: color }} /><strong>{entry.name}</strong>
                    {(event.stirred || event.catalyzed) && <em>{event.stirred && event.catalyzed ? '搅拌 · 催化' : event.stirred ? '搅拌' : '催化'}</em>}
                  </div>
                  <div className="reaction-entry-data"><span>步 {event.tick}</span><span>{event.x}, {event.y}</span><span>{event.temperature.toFixed(1)} °C</span></div>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </section>
  )
})

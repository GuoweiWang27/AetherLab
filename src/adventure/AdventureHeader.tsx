import { BookOpen, Compass, Droplet, FlaskConical, Lightbulb, LockKeyhole, Pickaxe, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import packageInfo from '../../package.json' with { type: 'json' }

export function AdventureHeader({ onBook, onLab }: { onBook: () => void; onLab: () => void }) {
  return (
    <header className="valley-header">
      <div className="valley-brand"><span><Compass /></span><div><strong>AetherLab</strong><small>探索模式 · v{packageInfo.version}</small></div></div>
      <div className="valley-nav">
        <button type="button" onClick={onBook}><BookOpen /> 发现图鉴</button>
        <button type="button" onClick={onLab}><FlaskConical /> 自由实验室</button>
      </div>
    </header>
  )
}

export function DiscoveryBook({ foundSalt, foundCopper, foundCircuit = false, foundTransport = false, foundWater = false, close }: {
  foundSalt: boolean; foundCopper: boolean; foundCircuit?: boolean; foundTransport?: boolean; foundWater?: boolean; close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  return (
    <dialog ref={dialog} className="valley-dialog" aria-labelledby="journal-title" onClose={close}>
      <header><div><span className="valley-kicker">探索记录</span><h2 id="journal-title">发现图鉴</h2></div><form method="dialog"><button className="valley-icon" aria-label="关闭发现图鉴"><X /></button></form></header>
      {foundSalt ? <div className="journal-entry"><Droplet /><div><h3>盐水分离</h3><p>加热让水化为蒸汽，盐留在加热槽。冷凝器把蒸汽转回淡水。</p><p>已发现材料 · 淡水、盐</p></div></div> :
        <div className="journal-entry"><LockKeyhole /><div><h3>尚未发现可记录的流程</h3><p>完成盐水分离实验，图鉴会记下你的第一项发现。</p></div></div>}
      {foundCopper && <div className="journal-entry"><Pickaxe /><div><h3>铜件铸造</h3><p>原生铜是天然存在的金属铜。从矿样中分拣后，熔化金属铜，将铜液注入铸模并冷却凝固。</p><p>已发现材料 · 原生铜、煤、铜件</p></div></div>}
      {foundCircuit && <div className="journal-entry"><Lightbulb /><div><h3>闭合直流回路</h3><p>闭合开关使电流流经检修灯，灯将电能转化为光和热。</p></div></div>}
      {foundTransport && <div className="journal-entry"><Lightbulb /><div><h3>定量送料控制</h3><p>反馈信号的测量位置会影响动作时机。回收计数落后于送料计数，停机时输送带上可能仍有样品。</p></div></div>}
      {foundWater && <div className="journal-entry"><Droplet /><div><h3>液位反馈控制</h3><p>液位探头检测目标水箱，达到设定值时断开水泵支路。</p></div></div>}
    </dialog>
  )
}

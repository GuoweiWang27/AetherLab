import { Award, BookOpen, CheckCircle2, Compass, Cpu, Droplet, Flame, FlaskConical, Lightbulb, LockKeyhole, Map, Pickaxe, ScrollText, Sparkles, Trophy, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import packageInfo from '../../package.json' with { type: 'json' }
import type { ExplorationSummary } from './journal'
export { WorldMapDialog as RegionMapDialog } from './WorldMapDialog'

export function AdventureHeader({ onBook, onMap, onTech, onLab, summary }: {
  onBook: () => void
  onMap?: () => void
  onTech?: () => void
  onLab: () => void
  summary?: ExplorationSummary
}) {
  return (
    <header className="valley-header">
      <div className="valley-brand"><span><Compass /></span><div><strong>AetherLab</strong><small>探索模式 · v{packageInfo.version}</small></div></div>
      <div className="valley-nav">
        {summary && <span className="adventure-badge" title="探索成就进度"><Trophy /> {summary.achievementCount}/{summary.achievements.length}</span>}
        {onTech && summary && (
          <button type="button" onClick={onTech} className={summary.techAvailable > 0 ? 'tech-ready-btn' : undefined}>
            <Sparkles /> 科技树 ({summary.techAvailable})
          </button>
        )}
        {onMap && <button type="button" onClick={onMap}><Map /> 探索地图</button>}
        <button type="button" onClick={onBook}><BookOpen /> 发现图鉴</button>
        <button type="button" onClick={onLab}><FlaskConical /> 自由实验室</button>
      </div>
    </header>
  )
}

export function DiscoveryBook({
  summary,
  foundSalt = false,
  foundCopper = false,
  foundCircuit = false,
  foundTransport = false,
  foundWater = false,
  close,
}: {
  summary?: ExplorationSummary
  foundSalt?: boolean
  foundCopper?: boolean
  foundCircuit?: boolean
  foundTransport?: boolean
  foundWater?: boolean
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<'journal' | 'achievements' | 'challenges'>('journal')
  useEffect(() => { dialog.current?.showModal() }, [])

  const salt = summary ? summary.foundSalt : foundSalt
  const copper = summary ? summary.foundCopper : foundCopper
  const circuit = summary ? summary.foundCircuit : foundCircuit
  const thermostat = summary ? summary.foundThermostat : false
  const transport = summary ? summary.foundTransport : foundTransport
  const water = summary ? summary.foundWater : foundWater
  const pulse = summary ? summary.foundPulse : false
  const crystal = summary ? summary.foundCrystal : false
  const archive = summary ? summary.foundArchive : false
  const linear = summary ? summary.foundLinear : false
  const wave = summary ? summary.foundWave : false
  const logic = summary ? summary.foundLogic : false
  const binary = summary ? summary.foundBinary : false
  const graph = summary ? summary.foundGraph : false
  const recurrence = summary ? summary.foundRecurrence : false
  const mathNote = summary ? summary.foundMathNote : false

  const hasAny = salt || copper || circuit || thermostat || transport || water || pulse || linear || wave || logic || binary || graph || recurrence

  return (
    <dialog ref={dialog} className="valley-dialog journal-dialog" aria-labelledby="journal-title" onClose={close}>
      <header>
        <div>
          <span className="valley-kicker">探索记录</span>
          <h2 id="journal-title">发现图鉴</h2>
        </div>
        <form method="dialog"><button className="valley-icon" aria-label="关闭发现图鉴"><X /></button></form>
      </header>

      {summary && (
        <div className="journal-tabs" role="tablist" aria-label="探索档案分页">
          <button type="button" role="tab" aria-selected={tab === 'journal'} onClick={() => setTab('journal')}>
            <BookOpen /> 图鉴 ({summary.discoveryCount}/{summary.discoveryTotal})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'achievements'} onClick={() => setTab('achievements')}>
            <Trophy /> 成就 ({summary.achievementCount}/{summary.achievements.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'challenges'} onClick={() => setTab('challenges')}>
            <Award /> 挑战 ({summary.challengeCount}/{summary.challenges.length})
          </button>
        </div>
      )}

      {tab === 'journal' && (
        <div className="journal-list">
          {!hasAny && (
            <div className="journal-entry"><LockKeyhole /><div><h3>尚未发现可记录的流程</h3><p>完成河谷盐水分离或数学线观测塔校准，图鉴会记下你的第一项发现。</p></div></div>
          )}
          {salt && <div className="journal-entry"><Droplet /><div><h3>盐水分离</h3><p>加热让水化为蒸汽，盐留在加热槽。冷凝器把蒸汽转回淡水。</p><p>已发现材料 · 淡水、盐</p></div></div>}
          {copper && <div className="journal-entry"><Pickaxe /><div><h3>铜件铸造</h3><p>原生铜是天然存在的金属铜。从矿样中分拣后，熔化金属铜，将铜液注入铸模并冷却凝固。</p><p>已发现材料 · 原生铜、煤、铜件</p></div></div>}
          {circuit && <div className="journal-entry"><Lightbulb /><div><h3>闭合直流回路</h3><p>闭合开关使电流流经检修灯，灯将电能转化为光和热。</p></div></div>}
          {thermostat && <div className="journal-entry"><Flame /><div><h3>自动恒温控制</h3><p>温度传感器读取样品温度，控制器在上限断开加热、在下限重新接通，利用回差避免频繁抖动。</p></div></div>}
          {transport && <div className="journal-entry"><Lightbulb /><div><h3>定量送料控制</h3><p>反馈信号的测量位置会影响动作时机。回收计数落后于送料计数，停机时输送带上可能仍有样品。</p></div></div>}
          {water && <div className="journal-entry"><Droplet /><div><h3>液位反馈控制</h3><p>液位探头检测目标水箱，达到设定值时断开水泵支路。</p></div></div>}
          {pulse && <div className="journal-entry"><Sparkles /><div><h3>定时脉冲充能</h3><p>通过控制导通与冷却间隔的占空比，降低平均热功率，使核心在安全温度内完成蓄能。</p>{crystal && <p>已发现材料 · 催化晶体</p>}</div></div>}
          {archive && <div className="journal-entry"><ScrollText /><div><h3>旧日观测手记</h3><p>前代实验员记录了整条实验链路的协作关系：河谷供水、洞穴铸件、遗迹自动化与深层脉冲充能。</p></div></div>}
          {linear && <div className="journal-entry"><Cpu /><div><h3>线性标定（一次函数）</h3><p>利用两个已知基准点确定斜率 k 与截距 b，可将原始传感器读数准确映射到物理量。</p></div></div>}
          {wave && <div className="journal-entry"><Sparkles /><div><h3>谐波叠加</h3><p>不同频率与振幅的正弦波线性叠加可合成复杂周期信号，这是傅里叶分析的直观起点。</p></div></div>}
          {logic && <div className="journal-entry"><Cpu /><div><h3>布尔联锁逻辑</h3><p>组合 XOR 与 AND 门可实现“双路互斥且总开关使能”的工业安全联锁，全部 8 组真值表可一一验证。</p></div></div>}
          {binary && <div className="journal-entry"><Cpu /><div><h3>二进制权重与偶校验</h3><p>用 8-4-2-1 权重表达十进制指令，并附加偶校验位，使总 1 个数为偶数以检测单比特错误。</p></div></div>}
          {graph && <div className="journal-entry"><Map /><div><h3>带权最短路（图论）</h3><p>边数最少不代表总损耗最低；沿权重累加最小的途径调度，可将 6 节点管网总损耗降至 9。</p></div></div>}
          {recurrence && <div className="journal-entry"><Sparkles /><div><h3>线性递推收敛</h3><p>递推 x(n+1) = a·x(n) + c 当 |a| &lt; 1 时收敛于不动点 c / (1 − a)，|a| ≥ 1 则发散。</p></div></div>}
          {mathNote && <div className="journal-entry"><ScrollText /><div><h3>算法中枢手记</h3><p>函数标定、布尔联锁与图论优化共同构成实验室的“数理骨架”，让物理与化学装置能精准协同。</p></div></div>}
        </div>
      )}

      {tab === 'achievements' && summary && (
        <div className="journal-list">
          {summary.achievements.map((item) => (
            <div key={item.id} className="journal-entry" data-unlocked={item.unlocked}>
              {item.unlocked ? <CheckCircle2 /> : <LockKeyhole />}
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'challenges' && summary && (
        <div className="journal-list">
          {summary.challenges.map((item) => (
            <div key={item.id} className="journal-entry" data-unlocked={item.completed}>
              {item.completed ? <Award /> : <LockKeyhole />}
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </dialog>
  )
}

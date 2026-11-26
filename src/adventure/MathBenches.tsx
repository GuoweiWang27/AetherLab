import { useMemo, useState } from 'react'
import {
  binaryChallenges,
  evaluateBinaryCode,
  evaluateLinearCalibration,
  evaluateLogicTruthTable,
  evaluateNetworkPath,
  evaluateRecurrence,
  evaluateWaveMatch,
  networkEdges,
  networkNodes,
  optimalNetworkCost,
  recurrenceTarget,
} from './mathPuzzles'
import type { GateType } from './mathPuzzles'

// M1-1: Linear Calibration Bench
export function LinearCalibrationBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [k, setK] = useState(1)
  const [b, setB] = useState(0)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateLinearCalibration(k, b), [k, b])

  return (
    <div className="math-bench">
      <p>传感器读数与真实物理量满足一次函数关系 y = k·x + b。根据 3 组基准采样点，反推正确的斜率 k 与零点偏移 b。</p>
      <div className="ruins-tools transport-controls">
        <label>斜率 k
          <select aria-label="斜率 k" value={k} onChange={(e) => setK(Number(e.target.value))}>
            {[0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((v) => <option key={v} value={v}>{v.toFixed(1)}</option>)}
          </select>
        </label>
        <label>偏移 b
          <select aria-label="偏移 b" value={b} onChange={(e) => setB(Number(e.target.value))}>
            {[-20, -15, -10, -5, 0, 5, 10].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录校准结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>任选两组基准点 (x₁, y₁) 和 (x₂, y₂)，斜率 k = (y₂ − y₁) / (x₂ − x₁)，再把任意一点代入 b = y − k·x 即可求得偏移。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>由 (4, 0) 与 (12, 20) 可得 k = (20 − 0) / (12 − 4) = 2.5，代入得 b = 0 − 2.5 × 4 = -10。</p>}
      </div>}
      <table className="math-table">
        <thead><tr><th>输入 x</th><th>基准目标 y</th><th>当前公式输出</th><th>误差</th><th>状态</th></tr></thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.x} data-ok={r.ok}>
              <td>{r.x}</td><td>{r.expected.toFixed(1)}</td><td>{r.actual.toFixed(1)}</td>
              <td>{r.error.toFixed(2)}</td><td>{r.ok ? '达标' : '偏差'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="device-message" role="status">
        {result.solved ? '三组基准点误差归零，线性校准完成！点击「记录校准结果」获取 +1 科技点。' : `当前最大误差 ${result.maxError.toFixed(2)}，请继续调整斜率 k 和偏移 b。`}
      </p>
    </div>
  )
}

// M1-2: Harmonic Wave Synthesis Bench
export function HarmonicWaveBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [a1, setA1] = useState(1)
  const [f1, setF1] = useState(1)
  const [a2, setA2] = useState(0)
  const [f2, setF2] = useState(2)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)

  const match = useMemo(() => evaluateWaveMatch({ a1, f1, a2, f2 }), [a1, f1, a2, f2])

  function toPath(samples: number[]) {
    return samples.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i / (samples.length - 1)) * 560 + 20} ${90 - v * 34}`).join(' ')
  }

  return (
    <div className="math-bench">
      <p>调节基波与谐波的振幅和频率，使合成曲线 y(t) = A₁·sin(f₁·t) + A₂·sin(f₂·t) 与虚线观测信号重合。</p>
      <div className="ruins-tools transport-controls">
        <label>基波振幅 A₁
          <select aria-label="基波振幅 A1" value={a1} onChange={(e) => setA1(Number(e.target.value))}>
            {[0.5, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v.toFixed(1)}</option>)}
          </select>
        </label>
        <label>基波频率 f₁
          <select aria-label="基波频率 f1" value={f1} onChange={(e) => setF1(Number(e.target.value))}>
            {[1, 2, 3].map((v) => <option key={v} value={v}>{v} Hz</option>)}
          </select>
        </label>
        <label>谐波振幅 A₂
          <select aria-label="谐波振幅 A2" value={a2} onChange={(e) => setA2(Number(e.target.value))}>
            {[0, 0.5, 1, 1.5].map((v) => <option key={v} value={v}>{v.toFixed(1)}</option>)}
          </select>
        </label>
        <label>谐波频率 f₂
          <select aria-label="谐波频率 f2" value={f2} onChange={(e) => setF2(Number(e.target.value))}>
            {[1, 2, 3, 4].map((v) => <option key={v} value={v}>{v} Hz</option>)}
          </select>
        </label>
        <button type="button" className={match.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!match.solved || completed} onClick={record}>记录谐波结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>先数出主波形在一个周期内完整起伏的次数确定基波频率 f₁ 与振幅 A₁，再观察波峰处的细小波纹数来确定高频谐波 f₂。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>将 A₁ 设为 1.5、f₁ 设为 1 Hz，再将 A₂ 设为 0.5、f₂ 设为 3 Hz 即可完全重合。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 180" role="img" aria-label="谐波合成波形图">
          <line x1="20" y1="90" x2="580" y2="90" stroke="#34505e" strokeDasharray="4 4" />
          <path d={toPath(match.expected)} fill="none" stroke="#eac69a" strokeWidth="2.5" strokeDasharray="6 4" />
          <path d={toPath(match.actual)} fill="none" stroke="#6ee7d8" strokeWidth="3" />
        </svg>
      </div>
      <p className="device-message" role="status">
        均方根误差 RMSE = <strong>{match.rmse.toFixed(3)}</strong> · {match.solved ? '波形完全重合！点击「记录谐波结果」获取 +1 科技点。' : '继续调整两路正弦波参数直到 RMSE < 0.08。'}
      </p>
    </div>
  )
}

// M2-1: Boolean Logic Gate Array Bench
export function LogicGateBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [gate1, setGate1] = useState<GateType>('AND')
  const [gate2, setGate2] = useState<GateType>('OR')
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateLogicTruthTable(gate1, gate2), [gate1, gate2])

  return (
    <div className="math-bench">
      <p>安全联锁要求：<strong>当且仅当 A 与 B 中恰好一路为 1（互斥），且总使能 C 为 1 时</strong>，最终输出为 1。选择两级逻辑门使全部 8 组真值表匹配。</p>
      <div className="ruins-tools transport-controls">
        <label>第一级门 G1（输入 A, B）
          <select aria-label="第一级门 G1" value={gate1} onChange={(e) => setGate1(e.target.value as GateType)}>
            {(['AND', 'OR', 'XOR', 'NAND'] as const).map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label>第二级门 G2（输入 G1, C）
          <select aria-label="第二级门 G2" value={gate2} onChange={(e) => setGate2(e.target.value as GateType)}>
            {(['AND', 'OR', 'XOR', 'NAND'] as const).map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录联锁结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>“两路恰好一路为 1”对应异或（XOR），“并且总使能 C 为 1”对应逻辑与（AND）。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>将第一级门 G1 设为 XOR，第二级门 G2 设为 AND。</p>}
      </div>}
      <table className="math-table">
        <thead><tr><th>A</th><th>B</th><th>C</th><th>目标输出</th><th>当前输出</th><th>校验</th></tr></thead>
        <tbody>
          {result.rows.map((r, i) => (
            <tr key={i} data-ok={r.ok}>
              <td>{r.a}</td><td>{r.b}</td><td>{r.c}</td><td>{r.expected}</td><td>{r.actual}</td><td>{r.ok ? '✓' : '✗'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="device-message" role="status">
        真值表匹配 <strong>{result.matched} / 8</strong> · {result.solved ? '联锁逻辑 100% 匹配！点击「记录联锁结果」获取 +1 科技点。' : '请调整两级逻辑门类型。'}
      </p>
    </div>
  )
}

// M2-2: 4-bit Binary + Even Parity Encoder
export function BinaryEncoderBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [step, setStep] = useState(0)
  const [bits, setBits] = useState<[boolean, boolean, boolean, boolean]>([false, false, false, false])
  const [parity, setParity] = useState(false)
  const [allPassed, setAllPassed] = useState(false)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)

  const current = binaryChallenges[step]!
  const check = evaluateBinaryCode(bits, parity, current.target)

  function toggleBit(index: number) {
    const next = [...bits] as [boolean, boolean, boolean, boolean]
    next[index] = !next[index]
    setBits(next)
  }

  function submitChannel() {
    if (!check.solved) return
    if (step + 1 < binaryChallenges.length) {
      setStep(step + 1)
      setBits([false, false, false, false])
      setParity(false)
    } else {
      setAllPassed(true)
    }
  }

  return (
    <div className="math-bench">
      <p>用 8-4-2-1 四个二进制权重开关编出目标十进制数，并设置偶校验位 P，使 5 个开关中「1」的总数为偶数。连续通过 3 个通道即可解锁。</p>
      <div className="ruins-tools">
        <span>当前任务：<strong>{allPassed ? '全部 3 通道已校验通过' : `${current.label}（${step + 1}/${binaryChallenges.length}）`}</strong></span>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>把目标数拆成 8、4、2、1 的和；然后数一下打开了几个权重开关：若是奇数个，就打开偶校验位 P 补成偶数。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>11 = 8+2+1（3个1，P=1）；6 = 4+2（2个1，P=0）；13 = 8+4+1（3个1，P=1）。</p>}
      </div>}
      <div className="binary-switches">
        {[8, 4, 2, 1].map((weight, i) => (
          <button key={weight} type="button" aria-pressed={bits[i]} disabled={allPassed} onClick={() => toggleBit(i)}>
            <small>权重 {weight}</small>
            <strong>{bits[i] ? '1' : '0'}</strong>
          </button>
        ))}
        <button type="button" aria-pressed={parity} disabled={allPassed} onClick={() => setParity(!parity)}>
          <small>偶校验 P</small>
          <strong>{parity ? '1' : '0'}</strong>
        </button>
      </div>
      <div className="ruins-tools">
        <span>当前十进制：<strong>{check.value}</strong>（目标 {current.target}）</span>
        <span>偶校验：<strong>{check.parityOk ? '通过（偶数个 1）' : '未通过（奇数个 1）'}</strong></span>
        {!allPassed && (
          <button type="button" className={check.solved ? 'ruins-record-ready' : undefined} disabled={!check.solved} onClick={submitChannel}>
            {step + 1 < binaryChallenges.length ? '提交并进入下一通道' : '完成最终通道'}
          </button>
        )}
        <button type="button" className={allPassed && !completed ? 'ruins-record-ready' : undefined}
          disabled={!allPassed || completed} onClick={record}>记录编码结果</button>
      </div>
    </div>
  )
}

// M3-1: Shortest Path Graph Bench
export function ShortestPathBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateNetworkPath(selected), [selected])
  const nodeMap = useMemo(() => new Map<string, (typeof networkNodes)[number]>(networkNodes.map((n) => [n.id, n])), [])

  function toggleEdge(id: string) {
    setSelected((prev) => prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id])
  }

  return (
    <div className="math-bench">
      <p>点击管网中的有向边，规划一条从 <strong>起点 S</strong> 到 <strong>核心 T</strong> 且总损耗最小的调度路径（理论最优损耗为 {optimalNetworkCost}）。</p>
      <div className="ruins-tools">
        <span>已选边数：<strong>{selected.length}</strong></span>
        <span>当前总损耗：<strong>{result.totalWeight}</strong></span>
        <button type="button" onClick={() => setSelected([])}>清空路径</button>
        <button type="button" className={result.optimal && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.optimal || completed} onClick={record}>记录路径结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>不要只看经过的节点数最少！有些看似绕路的边权重只有 1，组合起来反而比直连更省损耗。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>路径建议</button>
        {example && <p>依次选中 S→B（2）、B→A（1）、A→D（3）、D→C（1）、C→T（2），总损耗 = 2+1+3+1+2 = 9。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 240" role="img" aria-label="能源调度最短路图">
          {networkEdges.map((edge) => {
            const from = nodeMap.get(edge.from)!
            const to = nodeMap.get(edge.to)!
            const active = selected.includes(edge.id)
            const mx = (from.x + to.x) / 2
            const my = (from.y + to.y) / 2
            return (
              <g key={edge.id} className="graph-edge" onClick={() => toggleEdge(edge.id)}>
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="transparent" strokeWidth="18" />
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                  stroke={active ? '#7cf0d4' : '#4a6b7a'} strokeWidth={active ? 4.5 : 2.5} />
                <circle cx={mx} cy={my} r="12" fill={active ? '#1d4745' : '#14242f'} stroke={active ? '#7cf0d4' : '#587886'} strokeWidth="1.5" />
                <text x={mx} y={my + 4} textAnchor="middle" fill="#eef6f6" fontSize="11" fontWeight="600">{edge.weight}</text>
              </g>
            )
          })}
          {networkNodes.map((node) => (
            <g key={node.id}>
              <circle cx={node.x} cy={node.y} r="18" fill="#182e3b" stroke={node.id === 'S' || node.id === 'T' ? '#eac69a' : '#6ca2b3'} strokeWidth="2.5" />
              <text x={node.x} y={node.y + 4} textAnchor="middle" fill="#f2f7f7" fontSize="12" fontWeight="700">{node.id}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="ruins-tools">
        {networkEdges.map((edge) => (
          <button key={edge.id} type="button" aria-pressed={selected.includes(edge.id)} onClick={() => toggleEdge(edge.id)}>
            {edge.from}→{edge.to} ({edge.weight})
          </button>
        ))}
      </div>
      <p className="device-message" role="status">
        {result.optimal ? '已找到全局最短路径（总损耗 9）！点击「记录路径结果」获取 +1 科技点。'
          : result.reachesTarget ? `当前路径已连通 S 到 T，但总损耗 ${result.totalWeight} 偏高，还能继续优化。`
            : '请点击图中的边或下方按钮，组成一条从 S 到 T 的连续路径。'}
      </p>
    </div>
  )
}

// M3-2: Iterative Recurrence Convergence Bench
export function RecurrenceBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [a, setA] = useState(1.1)
  const [c, setC] = useState(10)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateRecurrence(a, c), [a, c])

  const path = result.values.map((v, i) => {
    const x = 30 + (i / 12) * 540
    const y = 160 - Math.max(0, Math.min(160, (v / 140) * 140))
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
  }).join(' ')
  const targetY = 160 - (recurrenceTarget / 140) * 140

  return (
    <div className="math-bench">
      <p>系统按线性递推 x(n+1) = a·x(n) + c 演化（初始 x₀ = 20）。选择衰减系数 a 与增量 c，使系统在 12 步内稳定收敛到目标值 <strong>100.0</strong>。</p>
      <div className="ruins-tools transport-controls">
        <label>系数 a
          <select aria-label="系数 a" value={a} onChange={(e) => setA(Number(e.target.value))}>
            {[0.2, 0.4, 0.5, 0.6, 0.8, 1.0, 1.1].map((v) => <option key={v} value={v}>{v.toFixed(1)}</option>)}
          </select>
        </label>
        <label>增量 c
          <select aria-label="增量 c" value={c} onChange={(e) => setC(Number(e.target.value))}>
            {[10, 20, 40, 50, 60, 80].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录收敛结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>当 |a| &lt; 1 时递推才会收敛，且不动点满足 x* = a·x* + c，即 c = x*·(1 − a)。为了在 12 步内快速收敛，a 不宜过于接近 1。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>例如设 a = 0.5、c = 50（或 a = 0.4、c = 60），不动点 c / (1 − a) = 100 且 12 步内误差小于 0.05。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 180" role="img" aria-label="递推收敛曲线图">
          <line x1="30" y1={targetY} x2="570" y2={targetY} stroke="#eac69a" strokeDasharray="6 4" strokeWidth="2" />
          <text x="566" y={targetY - 6} textAnchor="end" fill="#eac69a" fontSize="11">目标稳态 100.0</text>
          <path d={path} fill="none" stroke={result.diverged ? '#e0765c' : '#6ee7d8'} strokeWidth="3" />
          {result.values.map((v, i) => {
            const x = 30 + (i / 12) * 540
            const y = 160 - Math.max(0, Math.min(160, (v / 140) * 140))
            return <circle key={i} cx={x} cy={y} r="3.5" fill="#e9f7f4" />
          })}
        </svg>
      </div>
      <p className="device-message" role="status">
        第 12 步读数：<strong>{result.finalValue.toFixed(2)}</strong> · 理论不动点：<strong>{Number.isFinite(result.steadyState) ? result.steadyState.toFixed(1) : '发散'}</strong> · {result.solved ? '系统平稳收敛至 100.0！点击「记录收敛结果」获取 +1 科技点。' : result.diverged || !result.stable ? '当前 |a| ≥ 1，系统发散！请减小系数 a。' : '继续调整 a 与 c，使不动点等于 100 且 12 步内收敛到位。'}
      </p>
    </div>
  )
}

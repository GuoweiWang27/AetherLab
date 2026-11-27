import { useMemo, useState } from 'react'
import {
  crystalInitialSolute,
  evaluateAnnealing,
  evaluateBalancing,
  evaluateCatalysis,
  evaluateCrystallization,
  evaluateDensitySeparation,
  evaluateDilution,
  evaluateDistribution,
  evaluateTitration,
  solubilityAt,
  stockConcentration,
  targetConcentration,
  targetVolume,
  titrationPh,
} from './chemPuzzles'
import type { CircuitTopology, LayerZone, StirLevel } from './chemPuzzles'

// C1-1: Three-phase density separation
export function DensitySeparationBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [settled, setSettled] = useState(false)
  const [oil, setOil] = useState<LayerZone>('bottom')
  const [brine, setBrine] = useState<LayerZone>('top')
  const [sand, setSand] = useState<LayerZone>('middle')
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateDensitySeparation({ oil, brine, sand }, settled), [oil, brine, sand, settled])

  return (
    <div className="math-bench">
      <p>湿地的混合卤水含有燃料油（0.82 g/cm³）、盐水（1.08 g/cm³）和细沙（2.50 g/cm³）。先静置分层，再为三个收集槽指定正确的抽取液层。</p>
      <div className="ruins-tools transport-controls">
        <button type="button" aria-pressed={settled} onClick={() => setSettled(!settled)}>
          {settled ? '已静置分层' : '开始静置沉降'}
        </button>
        <label>燃料油槽
          <select aria-label="燃料油槽抽取层" value={oil} onChange={(e) => setOil(e.target.value as LayerZone)}>
            <option value="top">上层</option><option value="middle">中层</option><option value="bottom">底层</option>
          </select>
        </label>
        <label>清盐水槽
          <select aria-label="清盐水槽抽取层" value={brine} onChange={(e) => setBrine(e.target.value as LayerZone)}>
            <option value="top">上层</option><option value="middle">中层</option><option value="bottom">底层</option>
          </select>
        </label>
        <label>沙泥槽
          <select aria-label="沙泥槽抽取层" value={sand} onChange={(e) => setSand(e.target.value as LayerZone)}>
            <option value="top">上层</option><option value="middle">中层</option><option value="bottom">底层</option>
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录分离结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>互不相溶的物质静置后按密度从低到高由上至下排布：密度越小越浮在上方，密度越大越沉在底部。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>操作建议</button>
        {example && <p>先点击「开始静置沉降」，然后将燃料油槽设为「上层」、清盐水槽设为「中层」、沙泥槽设为「底层」。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 150" role="img" aria-label="三相密度分层示意图">
          <rect x="190" y="16" width="220" height="118" rx="8" fill="#132631" stroke="#628b9c" strokeWidth="2" />
          {settled ? <>
            <rect x="194" y="20" width="212" height="34" fill="#b88c4a" opacity="0.88" />
            <text x="300" y="42" textAnchor="middle" fill="#fff5df" fontSize="12">上层：燃料油 (0.82 g/cm³)</text>
            <rect x="194" y="54" width="212" height="42" fill="#3a86a1" opacity="0.9" />
            <text x="300" y="80" textAnchor="middle" fill="#e9f9ff" fontSize="12">中层：清盐水 (1.08 g/cm³)</text>
            <rect x="194" y="96" width="212" height="34" fill="#7c6d56" />
            <text x="300" y="118" textAnchor="middle" fill="#f3ebd8" fontSize="12">底层：细沙泥 (2.50 g/cm³)</text>
          </> : <>
            <rect x="194" y="20" width="212" height="110" fill="#50625b" />
            <text x="300" y="80" textAnchor="middle" fill="#dce7e2" fontSize="13">浑浊乳化混合液（尚未静置沉降）</text>
          </>}
        </svg>
      </div>
      <p className="device-message" role="status">
        已准确分离 <strong>{result.purity} / 3</strong> 相 · {result.solved ? '三相高纯度分离达标！点击「记录分离结果」获取 +1 科技点。' : settled ? '请按密度对应调整三个收集槽的抽取高度。' : '请先静置使混合液自然分层。'}
      </p>
    </div>
  )
}

// C1-2: Solubility & recrystallization
export function CrystallizationBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [heatTemp, setHeatTemp] = useState(40)
  const [coolTemp, setCoolTemp] = useState(30)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateCrystallization(heatTemp, coolTemp), [heatTemp, coolTemp])

  const curvePoints = Array.from({ length: 19 }, (_, i) => {
    const t = i * 5
    const s = solubilityAt(t)
    const x = 36 + (t / 95) * 530
    const y = 152 - Math.min(135, (s / 200) * 135)
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
  }).join(' ')

  return (
    <div className="math-bench">
      <p>100 g 水中投入了 {crystalInitialSolute} g 粗晶盐（溶解度随温度陡增）。先升温使晶体完全溶解（不高于 95 °C 防止干烧），再降温析出高纯晶体（析出率 ≥ 60%）。</p>
      <div className="ruins-tools transport-controls">
        <label>溶解温度
          <select aria-label="溶解温度" value={heatTemp} onChange={(e) => setHeatTemp(Number(e.target.value))}>
            {[30, 40, 50, 60, 70, 80, 90, 100].map((v) => <option key={v} value={v}>{v} °C</option>)}
          </select>
        </label>
        <label>冷却结晶温度
          <select aria-label="冷却结晶温度" value={coolTemp} onChange={(e) => setCoolTemp(Number(e.target.value))}>
            {[5, 10, 15, 20, 30, 40, 50].map((v) => <option key={v} value={v}>{v} °C</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录结晶结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>高温时溶解度须 ≥ 80 g 才能全溶（且不能超过 95 °C 沸腾干烧）；随后降到低温，溶质溶解度骤降便会大量析出晶体。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>将溶解温度设为 80 °C（溶解度 {solubilityAt(80)} g），冷却温度设为 10 °C（溶解度 {solubilityAt(10)} g），析出率即可超过 75%。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 170" role="img" aria-label="溶解度曲线图">
          <path d={curvePoints} fill="none" stroke="#78e2c4" strokeWidth="3" />
          <line x1="36" y1={152 - (80 / 200) * 135} x2="566" y2={152 - (80 / 200) * 135} stroke="#eac69a" strokeDasharray="5 4" />
          <text x="560" y={152 - (80 / 200) * 135 - 5} textAnchor="end" fill="#eac69a" fontSize="11">全溶门槛 80 g / 100g水</text>
        </svg>
      </div>
      <dl className="ruins-readings">
        <div><dt>热溶上限</dt><dd>{result.maxHot} g</dd></div>
        <div><dt>冷析残留</dt><dd>{result.maxCool} g</dd></div>
        <div><dt>结晶析出率</dt><dd>{result.yieldPercent}%</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '重结晶提纯达标！点击「记录结晶结果」获取 +1 科技点。'
          : result.dryBoil ? '温度超过 95 °C 会导致水分急剧沸腾干烧，请调低溶解温度。'
            : !result.fullDissolve ? '当前溶解温度偏低，80 g 粗晶尚未完全溶解。'
              : '请进一步降低冷却温度以提高晶体析出率至 60% 以上。'}
      </p>
    </div>
  )
}

// C2-1: Solution Dilution Bench
export function DilutionBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [stockMl, setStockMl] = useState(50)
  const [waterMl, setWaterMl] = useState(50)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateDilution(stockMl, waterMl), [stockMl, waterMl])

  return (
    <div className="math-bench">
      <p>利用浓度守恒公式 C₁·V₁ = C₂·V₂：将 {stockConcentration}% 催化母液稀释，精准配制总体积 <strong>{targetVolume} mL</strong>、目标浓度 <strong>{targetConcentration.toFixed(1)}%</strong> 的培养液。</p>
      <div className="ruins-tools transport-controls">
        <label>母液体积 V₁
          <select aria-label="母液体积" value={stockMl} onChange={(e) => setStockMl(Number(e.target.value))}>
            {[10, 15, 20, 25, 30, 40, 50].map((v) => <option key={v} value={v}>{v} mL</option>)}
          </select>
        </label>
        <label>纯水体积 V水
          <select aria-label="纯水体积" value={waterMl} onChange={(e) => setWaterMl(Number(e.target.value))}>
            {[50, 60, 70, 75, 80, 85, 90].map((v) => <option key={v} value={v}>{v} mL</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录配液结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>溶质总量不变：24% × V₁ = 6% × 100 mL，先算出所需母液 V₁，再用 100 mL 减去 V₁ 得到纯水体积。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>设母液体积为 25 mL、纯水体积为 75 mL，总体积恰好 100 mL 且浓度为 6.0%。</p>}
      </div>}
      <dl className="ruins-readings">
        <div><dt>配制总体积</dt><dd>{result.totalMl} mL</dd></div>
        <div><dt>最终浓度</dt><dd>{result.concentration.toFixed(2)}%</dd></div>
        <div><dt>配比状态</dt><dd>{result.solved ? '精准达标' : '未达标'}</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '培养液浓度与体积全部达标！点击「记录配液结果」获取 +1 科技点。'
          : !result.volumeOk ? `当前总体积为 ${result.totalMl} mL，需要恰好等于 ${targetVolume} mL。`
            : `当前浓度为 ${result.concentration.toFixed(2)}%，目标为 ${targetConcentration.toFixed(1)}%。`}
      </p>
    </div>
  )
}

// C2-2: Catalysis & Activation Energy Bench
export function CatalysisBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [catalyzed, setCatalyzed] = useState(false)
  const [tempC, setTempC] = useState(30)
  const [stir, setStir] = useState<StirLevel>('off')
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateCatalysis(catalyzed, tempC, stir), [catalyzed, tempC, stir])

  return (
    <div className="math-bench">
      <p>目标是在不使活性酶/产物热失活（≤ 70 °C）的前提下，使反应产率达到 <strong>≥ 85%</strong>。调节催化晶体投入、反应温度与搅拌强度。</p>
      <div className="ruins-tools transport-controls">
        <button type="button" aria-pressed={catalyzed} onClick={() => setCatalyzed(!catalyzed)}>
          {catalyzed ? '已投入催化晶体' : '投入催化晶体'}
        </button>
        <label>反应温度
          <select aria-label="反应温度" value={tempC} onChange={(e) => setTempC(Number(e.target.value))}>
            {[25, 35, 45, 55, 65, 75, 85].map((v) => <option key={v} value={v}>{v} °C</option>)}
          </select>
        </label>
        <label>搅拌强度
          <select aria-label="搅拌强度" value={stir} onChange={(e) => setStir(e.target.value as StirLevel)}>
            <option value="off">静置</option><option value="medium">中速搅拌</option><option value="high">高速搅拌</option>
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录催化结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>催化剂能显著降低反应活化能，使反应在温和温度下即可高速进行，同时配合搅拌加快分子接触，避免高温失活。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>点击「投入催化晶体」，将温度设为 55 °C 或 65 °C，并将搅拌设为「高速搅拌」。</p>}
      </div>}
      <dl className="ruins-readings">
        <div><dt>活化能垒</dt><dd>{catalyzed ? '低（已催化）' : '高（未催化）'}</dd></div>
        <div><dt>热失活状态</dt><dd>{result.deactivated ? '已失活 (>70 °C)' : '活性正常'}</dd></div>
        <div><dt>有效产率</dt><dd>{result.effectiveYield}%</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '催化协同产率达标！点击「记录催化结果」获取 +1 科技点。'
          : result.deactivated ? '温度超过 70 °C 引发副反应热失活，请降温并借助催化剂！'
            : !catalyzed ? '未加催化剂时活化能过高，温和温度下产率不足。'
              : '请适当提高温度（45–65 °C）或加强搅拌以提升产率至 85% 以上。'}
      </p>
    </div>
  )
}

// C3-1: Acid-Base Titration Bench
export function TitrationBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [baseMl, setBaseMl] = useState(0)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateTitration(baseMl), [baseMl])

  const curve = Array.from({ length: 41 }, (_, i) => {
    const ml = i
    const ph = titrationPh(ml)
    const x = 36 + (ml / 40) * 530
    const y = 152 - (ph / 14) * 134
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
  }).join(' ')

  const curX = 36 + (Math.min(40, baseMl) / 40) * 530
  const curY = 152 - (result.ph / 14) * 134

  function add(delta: number) {
    setBaseMl((prev) => Math.min(40, Math.round((prev + delta) * 10) / 10))
  }

  return (
    <div className="math-bench">
      <p>向 20 mL 未知浓度酸液中滴加 0.10 mol/L 标准碱液。观察指示剂与 pH 曲线，精准停在中性等当点（pH 6.5–7.5）。</p>
      <div className="ruins-tools">
        <button type="button" onClick={() => add(5)}>+5.0 mL</button>
        <button type="button" onClick={() => add(1)}>+1.0 mL</button>
        <button type="button" onClick={() => add(0.2)}>+0.2 mL</button>
        <button type="button" onClick={() => setBaseMl(0)}>重置滴定管</button>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录滴定结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>临近等当点时 pH 会发生陡峭突跃，前期可用 +5 mL 快速逼近，超过 20 mL 后改用 +1 mL 和 +0.2 mL 细滴。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>等当点位于 24.0 mL（点四次 +5.0 mL 再点四次 +1.0 mL 即可精确停在 pH 7.00）。</p>}
      </div>}
      <div className="math-plot">
        <svg viewBox="0 0 600 170" role="img" aria-label="酸碱滴定 pH 曲线">
          <line x1="36" y1={152 - (7 / 14) * 134} x2="566" y2={152 - (7 / 14) * 134} stroke="#eac69a" strokeDasharray="5 4" />
          <path d={curve} fill="none" stroke="#6894a6" strokeWidth="2" opacity="0.55" />
          <circle cx={curX} cy={curY} r="7" fill={result.solved ? '#7ef0c2' : result.ph > 7.5 ? '#5ea4eb' : '#e68c6c'} stroke="#fff" strokeWidth="2" />
        </svg>
      </div>
      <dl className="ruins-readings">
        <div><dt>已滴加碱液</dt><dd>{baseMl.toFixed(1)} mL</dd></div>
        <div><dt>当前 pH</dt><dd>{result.ph.toFixed(2)}</dd></div>
        <div><dt>指示剂颜色</dt><dd>{result.indicator}</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '精准到达中和等当点！点击「记录滴定结果」获取 +1 科技点。' : result.ph > 7.5 ? '已滴加过量呈碱性，请点「重置滴定管」重新细滴。' : '请继续滴加标准碱液，接近突跃区时改用小步长。'}
      </p>
    </div>
  )
}

// C3-2: Chemical Equation Balancing Bench
export function BalancingBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [r1, setR1] = useState<[number, number, number, number]>([1, 1, 1, 1])
  const [r2, setR2] = useState<[number, number, number]>([1, 1, 1])
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateBalancing(r1, r2), [r1, r2])

  const opts = [1, 2, 3, 4]
  return (
    <div className="math-bench">
      <p>依据质量守恒定律，为以下两条关键化学方程式配平最小正整数系数，使左右两侧每种元素的原子数相等。</p>
      <div className="ruins-tools transport-controls">
        <span>反应 1：</span>
        <select aria-label="CH4系数" value={r1[0]} onChange={(e) => setR1([Number(e.target.value), r1[1], r1[2], r1[3]])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>CH₄ +</span>
        <select aria-label="O2系数" value={r1[1]} onChange={(e) => setR1([r1[0], Number(e.target.value), r1[2], r1[3]])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>O₂ →</span>
        <select aria-label="CO2系数" value={r1[2]} onChange={(e) => setR1([r1[0], r1[1], Number(e.target.value), r1[3]])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>CO₂ +</span>
        <select aria-label="H2O系数" value={r1[3]} onChange={(e) => setR1([r1[0], r1[1], r1[2], Number(e.target.value)])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>H₂O · <strong>{result.r1Ok ? '已配平 ✓' : '未守恒'}</strong></span>
      </div>
      <div className="ruins-tools transport-controls">
        <span>反应 2：</span>
        <select aria-label="电解H2O系数" value={r2[0]} onChange={(e) => setR2([Number(e.target.value), r2[1], r2[2]])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>H₂O →</span>
        <select aria-label="H2系数" value={r2[1]} onChange={(e) => setR2([r2[0], Number(e.target.value), r2[2]])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>H₂ +</span>
        <select aria-label="生成O2系数" value={r2[2]} onChange={(e) => setR2([r2[0], r2[1], Number(e.target.value)])}>{opts.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <span>O₂ · <strong>{result.r2Ok ? '已配平 ✓' : '未守恒'}</strong></span>
      </div>
      <div className="ruins-tools">
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录配平结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>先数左右两边的 C 和 H 原子配平，最后核对 O 原子总数。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>系数建议</button>
        {example && <p>反应 1：1 CH₄ + 2 O₂ → 1 CO₂ + 2 H₂O；反应 2：2 H₂O → 2 H₂ + 1 O₂。</p>}
      </div>}
      <p className="device-message" role="status">
        {result.solved ? '两条反应式全部满足原子守恒！点击「记录配平结果」获取 +1 科技点。' : '请调整系数直到两条方程式均显示「已配平 ✓」。'}
      </p>
    </div>
  )
}

// P4-1: Glass Annealing Bench
export function AnnealingBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [meltTemp, setMeltTemp] = useState(1200)
  const [annealTemp, setAnnealTemp] = useState(350)
  const [coolRate, setCoolRate] = useState(35)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateAnnealing(meltTemp, annealTemp, coolRate), [meltTemp, annealTemp, coolRate])

  return (
    <div className="math-bench">
      <p>石英砂需加热至 ≥ 1500 °C 熔融成液态玻璃，再经过合理退火保温与缓慢降温释放热应力（内应力 ≤ 35 MPa 才不会炸裂）。</p>
      <div className="ruins-tools transport-controls">
        <label>熔融温度
          <select aria-label="熔融温度" value={meltTemp} onChange={(e) => setMeltTemp(Number(e.target.value))}>
            {[1200, 1400, 1500, 1600].map((v) => <option key={v} value={v}>{v} °C</option>)}
          </select>
        </label>
        <label>退火保温区
          <select aria-label="退火保温区" value={annealTemp} onChange={(e) => setAnnealTemp(Number(e.target.value))}>
            {[350, 450, 550, 650].map((v) => <option key={v} value={v}>{v} °C</option>)}
          </select>
        </label>
        <label>冷却速率
          <select aria-label="冷却速率" value={coolRate} onChange={(e) => setCoolRate(Number(e.target.value))}>
            {[10, 15, 25, 35].map((v) => <option key={v} value={v}>{v} °C/min</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录退火结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>熔融后若降温过快，玻璃内外收缩不均会产生巨大热应力。选择 500–600 °C 退火保温并把冷速降到 ≤ 15 °C/min。</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>熔融温度 1500 °C、退火保温区 550 °C、冷却速率 10 °C/min。</p>}
      </div>}
      <dl className="ruins-readings">
        <div><dt>熔融状态</dt><dd>{result.melted ? '已熔融' : '未达熔点'}</dd></div>
        <div><dt>残余热应力</dt><dd>{result.stress} MPa</dd></div>
        <div><dt>成品检测</dt><dd>{result.solved ? '完整耐热玻璃' : result.cracked ? '应力炸裂' : '未成形'}</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '耐热观察窗退火成功！点击「记录退火结果」获取 +1 科技点。' : !result.melted ? '温度不足 1500 °C，石英砂未熔化。' : '残余应力高于 35 MPa，请调整退火温度或放慢冷却速率。'}
      </p>
    </div>
  )
}

// P4-2: Series / Parallel Power Distribution Bench
export function DistributionBench({ completed, record }: { completed: boolean; record: () => void }) {
  const [topology, setTopology] = useState<CircuitTopology>('series')
  const [limiterOhms, setLimiterOhms] = useState(0)
  const [hint, setHint] = useState(false)
  const [example, setExample] = useState(false)
  const result = useMemo(() => evaluateDistribution(topology, limiterOhms), [topology, limiterOhms])

  return (
    <div className="math-bench">
      <p>12 V 直流母线配有 <strong>2.5 A 保险丝</strong>，需要同时驱动两台 6 Ω 设备（主炉温控与冷却风机）。选择拓扑与限流电阻，使总电流 ≤ 2.5 A 且<strong>每台设备功率 ≥ 4.0 W</strong>。</p>
      <div className="ruins-tools transport-controls">
        <label>连接拓扑
          <select aria-label="连接拓扑" value={topology} onChange={(e) => setTopology(e.target.value as CircuitTopology)}>
            <option value="series">串联（两台首尾相连）</option>
            <option value="parallel">并联（两台各自独立支路）</option>
          </select>
        </label>
        <label>母线限流电阻
          <select aria-label="母线限流电阻" value={limiterOhms} onChange={(e) => setLimiterOhms(Number(e.target.value))}>
            {[0, 2, 3, 4, 6].map((v) => <option key={v} value={v}>{v} Ω</option>)}
          </select>
        </label>
        <button type="button" className={result.solved && !completed ? 'ruins-record-ready' : undefined}
          disabled={!result.solved || completed} onClick={record}>记录配电结果</button>
        <button type="button" aria-expanded={hint} onClick={() => { setHint(!hint); setExample(false) }}>提示</button>
      </div>
      {hint && <div className="apparatus-hint">
        <p>两台 6 Ω 串联时总阻 12 Ω，电流仅 1 A（单台 6 W，但需注意加电阻后功率下降）；并联时等效 3 Ω，不加限流会达 4 A 烧保险丝，串联适当限流电阻即可兼顾保险丝与功率！</p>
        <button type="button" aria-expanded={example} onClick={() => setExample(!example)}>参数建议</button>
        {example && <p>可选「并联 + 2 Ω 限流电阻」（总阻 5 Ω，总电流 2.4 A ≤ 2.5 A，单台功率 8.64 W）或「串联 + 0 Ω 限流电阻」（总电流 1.0 A，单台功率 6.0 W）。</p>}
      </div>}
      <dl className="ruins-readings">
        <div><dt>总电流 (上限 2.5A)</dt><dd>{result.totalCurrent.toFixed(2)} A</dd></div>
        <div><dt>单台设备功率</dt><dd>{result.blown ? '0.00 W' : `${result.loadPower.toFixed(2)} W`}</dd></div>
        <div><dt>保险丝状态</dt><dd>{result.blown ? '过流熔断' : result.powerOk ? '安全达标' : '功率偏低'}</dd></div>
      </dl>
      <p className="device-message" role="status">
        {result.solved ? '配电回路安全达标！点击「记录配电结果」获取 +1 科技点。' : result.blown ? '总电流超过 2.5 A，保险丝已熔断！请增加限流电阻或调整拓扑。' : '单台设备功率不足 4.0 W，请减小限流电阻。'}
      </p>
    </div>
  )
}

// Pure scientific & game models for Branch C (Chemistry) and Branch P4 (Geothermal Foundry)

// C1-1: Three-phase density separation (oil top, brine middle, sand bottom)
export type LayerZone = 'top' | 'middle' | 'bottom'
export interface SeparationSelection {
  oil: LayerZone
  brine: LayerZone
  sand: LayerZone
}

export function evaluateDensitySeparation(sel: SeparationSelection, settled: boolean) {
  const oilOk = settled && sel.oil === 'top'
  const brineOk = settled && sel.brine === 'middle'
  const sandOk = settled && sel.sand === 'bottom'
  return {
    oilOk,
    brineOk,
    sandOk,
    purity: [oilOk, brineOk, sandOk].filter(Boolean).length,
    solved: oilOk && brineOk && sandOk,
  }
}

// C1-2: Solubility & recrystallization curve (KNO3-like steep temperature solubility, g per 100g water)
export function solubilityAt(tempC: number): number {
  return Math.round((13 + 0.015 * tempC * tempC + 0.45 * tempC) * 10) / 10
}

export const crystalInitialSolute = 80 // grams added to 100g water

export function evaluateCrystallization(heatTemp: number, coolTemp: number) {
  const maxHot = solubilityAt(heatTemp)
  const maxCool = solubilityAt(coolTemp)
  const dissolved = Math.min(crystalInitialSolute, maxHot)
  const fullDissolve = maxHot >= crystalInitialSolute && heatTemp <= 95
  const dryBoil = heatTemp > 95
  const precipitated = coolTemp < heatTemp ? Math.max(0, dissolved - maxCool) : 0
  const yieldPercent = Math.round((precipitated / crystalInitialSolute) * 100)
  const solved = fullDissolve && !dryBoil && coolTemp < heatTemp && yieldPercent >= 60
  return { maxHot, maxCool, dissolved, precipitated, yieldPercent, fullDissolve, dryBoil, solved }
}

// C2-1: Concentration & dilution (C1 * V1 = C2 * V2)
// Stock concentration = 24%, target = 100 mL at 6.0% -> 25 mL stock + 75 mL water
export const stockConcentration = 24
export const targetVolume = 100
export const targetConcentration = 6

export function evaluateDilution(stockMl: number, waterMl: number) {
  const totalMl = stockMl + waterMl
  const concentration = totalMl > 0 ? (stockMl * stockConcentration) / totalMl : 0
  const volumeOk = totalMl === targetVolume
  const concOk = Math.abs(concentration - targetConcentration) <= 0.1
  return { totalMl, concentration, volumeOk, concOk, solved: volumeOk && concOk }
}

// C2-2: Catalytic reaction rate & activation energy
export type StirLevel = 'off' | 'medium' | 'high'

export function evaluateCatalysis(catalyzed: boolean, tempC: number, stir: StirLevel) {
  const deactivated = tempC > 70
  const stirFactor = stir === 'high' ? 1.0 : stir === 'medium' ? 0.88 : 0.6
  const baseYield = catalyzed
    ? Math.min(100, Math.max(0, (tempC - 15) * 2.2))
    : Math.min(100, Math.max(0, (tempC - 45) * 1.4))
  const effectiveYield = deactivated
    ? Math.max(10, Math.round(baseYield * 0.35))
    : Math.min(100, Math.round(baseYield * stirFactor))
  const solved = catalyzed && !deactivated && tempC >= 45 && tempC <= 65 && effectiveYield >= 85
  return { effectiveYield, deactivated, solved }
}

// C3-1: Acid-base titration (20 mL of 0.12 M strong acid titrated by 0.10 M strong base -> equivalence at 24.0 mL)
export const titrationEquivalenceMl = 24

export function titrationPh(baseMl: number): number {
  const acidMoles = 0.02 * 0.12 // 0.0024 mol
  const baseMoles = (baseMl / 1000) * 0.10
  const totalVolL = (20 + baseMl) / 1000
  const diff = acidMoles - baseMoles
  if (Math.abs(diff) < 1e-6) return 7.0
  if (diff > 0) {
    const h = diff / totalVolL
    return Math.max(0.5, Math.min(6.95, -Math.log10(h)))
  }
  const oh = -diff / totalVolL
  return Math.min(13.5, Math.max(7.05, 14 + Math.log10(oh)))
}

export function evaluateTitration(baseMl: number) {
  const ph = titrationPh(baseMl)
  const solved = Math.abs(baseMl - titrationEquivalenceMl) <= 0.25 && ph >= 6.5 && ph <= 7.5
  const indicator = ph < 6.4 ? '酸性（橙红）' : ph > 7.6 ? '碱性（深蓝）' : '中性等当点（翠绿）'
  return { ph, indicator, solved }
}

// C3-2: Stoichiometry balancing (2 reactions)
// R1: a CH4 + b O2 -> c CO2 + d H2O  (1, 2, 1, 2)
// R2: a H2O -> b H2 + c O2            (2, 2, 1)
export function evaluateBalancing(r1: [number, number, number, number], r2: [number, number, number]) {
  const [a1, b1, c1, d1] = r1
  const r1Valid = a1 > 0 && b1 > 0 && c1 > 0 && d1 > 0
  const r1C = a1 === c1
  const r1H = 4 * a1 === 2 * d1
  const r1O = 2 * b1 === 2 * c1 + d1
  const r1Ok = r1Valid && r1C && r1H && r1O

  const [a2, b2, c2] = r2
  const r2Valid = a2 > 0 && b2 > 0 && c2 > 0
  const r2H = 2 * a2 === 2 * b2
  const r2O = a2 === 2 * c2
  const r2Ok = r2Valid && r2H && r2O

  return { r1Ok, r2Ok, solved: r1Ok && r2Ok }
}

// P4-1: Glass melting & annealing stress model
export function evaluateAnnealing(meltTemp: number, annealTemp: number, coolRate: number) {
  const melted = meltTemp >= 1500
  const annealOk = annealTemp >= 500 && annealTemp <= 600
  const ratePenalty = Math.max(0, (coolRate - 15) * 3.2)
  const tempPenalty = annealOk ? 0 : Math.abs(annealTemp - 550) * 0.22
  const stress = melted ? Math.round(12 + ratePenalty + tempPenalty) : 100
  const cracked = melted && stress > 35
  const solved = melted && annealOk && !cracked && stress <= 35
  return { melted, annealOk, stress, cracked, solved }
}

// P4-2: Series/parallel power distribution under a 2.5A fuse (12V source, two 6 ohm loads + limiter resistor)
export type CircuitTopology = 'series' | 'parallel'

export function evaluateDistribution(topology: CircuitTopology, limiterOhms: number) {
  const sourceV = 12
  const loadOhms = 6
  const fuseLimit = 2.5
  let totalResistance: number
  let totalCurrent: number
  let loadPower: number

  if (topology === 'series') {
    totalResistance = limiterOhms + loadOhms * 2
    totalCurrent = sourceV / totalResistance
    loadPower = totalCurrent * totalCurrent * loadOhms
  } else {
    const parallelLoads = loadOhms / 2 // 3 ohms
    totalResistance = limiterOhms + parallelLoads
    totalCurrent = sourceV / totalResistance
    const branchCurrent = totalCurrent / 2
    loadPower = branchCurrent * branchCurrent * loadOhms
  }

  const blown = totalCurrent > fuseLimit
  const powerOk = !blown && loadPower >= 4.0
  const solved = !blown && powerOk
  return { totalResistance, totalCurrent, loadPower, blown, powerOk, solved }
}

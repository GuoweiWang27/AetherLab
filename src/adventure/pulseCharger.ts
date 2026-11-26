export const pulseAmbient = 22
export const pulseMaxTemp = 85
export const pulseTargetCharge = 100
export const pulseMinPower = 1

export interface PulseConfig {
  onTicks: number
  offTicks: number
}

export interface PulseState {
  tick: number
  charge: number
  temperature: number
  peakTemperature: number
  pulseOn: boolean
  overheated: boolean
  completed: boolean
}

export const initialPulseState: PulseState = {
  tick: 0,
  charge: 0,
  temperature: pulseAmbient,
  peakTemperature: pulseAmbient,
  pulseOn: true,
  overheated: false,
  completed: false,
}

export function isPulseGateOpen(tick: number, config: PulseConfig): boolean {
  const on = Math.max(1, Math.round(config.onTicks))
  const off = Math.max(0, Math.round(config.offTicks))
  if (off === 0) return true
  const period = on + off
  return (tick % period) < on
}

export function stepPulse(state: PulseState, availablePower: number, config: PulseConfig): PulseState {
  if (state.overheated || state.completed) return state
  const pulseOn = isPulseGateOpen(state.tick, config)
  const activePower = pulseOn && availablePower >= pulseMinPower ? availablePower : 0
  const cooling = (state.temperature - pulseAmbient) * 0.011
  const nextTemp = Math.max(pulseAmbient, state.temperature + activePower * 0.42 - cooling)
  const peakTemperature = Math.max(state.peakTemperature, nextTemp)
  if (nextTemp >= pulseMaxTemp) {
    return {
      tick: state.tick + 1,
      charge: state.charge,
      temperature: pulseMaxTemp,
      peakTemperature: Math.max(peakTemperature, pulseMaxTemp),
      pulseOn: false,
      overheated: true,
      completed: false,
    }
  }
  const nextCharge = Math.min(pulseTargetCharge, state.charge + activePower * 0.16)
  const completed = nextCharge >= pulseTargetCharge
  return {
    tick: state.tick + 1,
    charge: nextCharge,
    temperature: nextTemp,
    peakTemperature,
    pulseOn: completed ? false : pulseOn,
    overheated: false,
    completed,
  }
}
